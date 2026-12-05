import crypto from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  KnowledgeLearningLevel,
  KnowledgeReviewDecision,
  MachineryKnowledgeStatus,
  MachineryResourceType,
  MachinerySectionType,
  Prisma,
  ResourceSourceAuthority,
  VerificationStatus,
} from '@marinex/database';
import {
  canTransitionMachineryStatus,
  CreateMachineryInput,
  MachineryKnowledgeStatus as SharedStatus,
} from '@marinex/shared';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { AuditService } from '../common/services/audit.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MachineryService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditService) private readonly auditService: AuditService,
  ) {}

  private slugify(value: string): string {
    return (
      value
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 65) +
      '-' +
      crypto.randomBytes(2).toString('hex')
    );
  }

  async listCategories() {
    const categories = await this.prisma.machineryCategory.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: 'asc' },
      include: {
        _count: {
          select: {
            machinery: { where: { status: MachineryKnowledgeStatus.PUBLISHED } },
          },
        },
      },
    });
    return { data: categories };
  }

  async listManufacturers() {
    const data = await this.prisma.machineryManufacturer.findMany({
      where: { isVerified: true },
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { models: true, machineryItems: true } },
      },
    });
    return { data };
  }

  async listPublic(params: {
    search?: string;
    categoryId?: string;
    categoryCode?: string;
    manufacturerId?: string;
    industry?: string;
    learningLevel?: KnowledgeLearningLevel;
    sort?: 'relevance' | 'recent';
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.min(50, Math.max(1, params.limit ?? 12));

    const where: Prisma.MachineryWhereInput = {
      status: MachineryKnowledgeStatus.PUBLISHED,
      ...(params.categoryId ? { categoryId: params.categoryId } : {}),
      ...(params.categoryCode
        ? { category: { code: params.categoryCode.toUpperCase() } }
        : {}),
      ...(params.manufacturerId ? { manufacturerId: params.manufacturerId } : {}),
      ...(params.industry
        ? {
            applications: {
              some: {
                OR: [
                  { industrySector: { contains: params.industry, mode: 'insensitive' } },
                  { applicationTitle: { contains: params.industry, mode: 'insensitive' } },
                ],
              },
            },
          }
        : {}),
      ...(params.learningLevel
        ? {
            sections: {
              some: { learningLevel: params.learningLevel },
            },
          }
        : {}),
      ...(params.search
        ? {
            OR: [
              { name: { contains: params.search, mode: 'insensitive' } },
              { subcategory: { contains: params.search, mode: 'insensitive' } },
              { classification: { contains: params.search, mode: 'insensitive' } },
              { summary: { contains: params.search, mode: 'insensitive' } },
              { modelSummary: { contains: params.search, mode: 'insensitive' } },
              { category: { name: { contains: params.search, mode: 'insensitive' } } },
              { manufacturer: { name: { contains: params.search, mode: 'insensitive' } } },
              {
                models: {
                  some: { modelName: { contains: params.search, mode: 'insensitive' } },
                },
              },
              {
                applications: {
                  some: {
                    OR: [
                      { applicationTitle: { contains: params.search, mode: 'insensitive' } },
                      { industrySector: { contains: params.search, mode: 'insensitive' } },
                    ],
                  },
                },
              },
              {
                components: {
                  some: {
                    OR: [
                      { name: { contains: params.search, mode: 'insensitive' } },
                      { subsystem: { contains: params.search, mode: 'insensitive' } },
                    ],
                  },
                },
              },
              {
                sections: {
                  some: { content: { contains: params.search, mode: 'insensitive' } },
                },
              },
            ],
          }
        : {}),
    };

    const orderBy: Prisma.MachineryOrderByWithRelationInput[] =
      params.sort === 'recent'
        ? [{ publishedAt: 'desc' }, { updatedAt: 'desc' }]
        : [{ category: { displayOrder: 'asc' } }, { name: 'asc' }];

    const [data, total] = await Promise.all([
      this.prisma.machinery.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          category: { select: { id: true, code: true, name: true, slug: true } },
          manufacturer: { select: { id: true, name: true, isVerified: true } },
          _count: {
            select: { components: true, resources: true, sections: true },
          },
        },
      }),
      this.prisma.machinery.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async getSuggestions(q: string) {
    const query = q.trim();
    if (query.length < 2) return { data: [] };

    const [machinery, components] = await Promise.all([
      this.prisma.machinery.findMany({
        where: {
          status: MachineryKnowledgeStatus.PUBLISHED,
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { subcategory: { contains: query, mode: 'insensitive' } },
          ],
        },
        take: 6,
        select: { id: true, name: true, slug: true, category: { select: { name: true } } },
      }),
      this.prisma.machineryComponent.findMany({
        where: {
          name: { contains: query, mode: 'insensitive' },
          machinery: { status: MachineryKnowledgeStatus.PUBLISHED },
        },
        take: 4,
        select: {
          name: true,
          machinery: { select: { id: true, name: true, slug: true } },
        },
      }),
    ]);

    const suggestions = [
      ...machinery.map((m) => ({
        label: m.name,
        subtitle: m.category.name,
        href: `/knowledge-hub/${m.slug}`,
      })),
      ...components.map((c) => ({
        label: `${c.name} (Component)`,
        subtitle: c.machinery.name,
        href: `/knowledge-hub/${c.machinery.slug}`,
      })),
    ];

    return { data: suggestions.slice(0, 8) };
  }

  async getDetail(idOrSlug: string, viewer?: AuthenticatedUser) {
    const item = await this.prisma.machinery.findFirst({
      where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
      include: {
        category: true,
        manufacturer: true,
        models: { where: { isVerified: true } },
        applications: true,
        components: { orderBy: { orderIndex: 'asc' } },
        sections: { orderBy: { orderIndex: 'asc' } },
        resources: {
          where:
            viewer?.role === 'ADMIN'
              ? undefined
              : {
                  status: MachineryKnowledgeStatus.PUBLISHED,
                  verificationStatus: VerificationStatus.VERIFIED,
                },
          orderBy: [{ isOfficialManufacturer: 'desc' }, { createdAt: 'desc' }],
        },
        skills: { include: { skill: true } },
        trainingLinks: {
          include: {
            trainingOpportunity: {
              include: {
                provider: { include: { organisation: { select: { name: true } } } },
              },
            },
          },
        },
        reviewer: { select: { id: true, fullName: true } },
        author: { select: { id: true, fullName: true } },
        reviews: {
          orderBy: { createdAt: 'desc' },
          take: 5,
          include: { reviewer: { select: { fullName: true } } },
        },
        versions: { orderBy: { versionNumber: 'desc' }, take: 5 },
      },
    });

    if (!item) {
      throw new NotFoundException('Machinery profile not found');
    }

    const isAdmin = viewer?.role === 'ADMIN';
    const isAuthor = viewer?.id === item.authorId;

    if (item.status !== MachineryKnowledgeStatus.PUBLISHED && !isAdmin && !isAuthor) {
      throw new ForbiddenException('This machinery profile is not yet published');
    }

    return item;
  }

  async listResources(params: {
    machineryId?: string;
    categoryId?: string;
    manufacturerId?: string;
    resourceType?: MachineryResourceType;
    officialOnly?: boolean;
  }) {
    const data = await this.prisma.machineryResource.findMany({
      where: {
        status: MachineryKnowledgeStatus.PUBLISHED,
        verificationStatus: VerificationStatus.VERIFIED,
        ...(params.machineryId ? { machineryId: params.machineryId } : {}),
        ...(params.manufacturerId ? { manufacturerId: params.manufacturerId } : {}),
        ...(params.resourceType ? { resourceType: params.resourceType } : {}),
        ...(params.officialOnly ? { isOfficialManufacturer: true } : {}),
        ...(params.categoryId
          ? { machinery: { categoryId: params.categoryId } }
          : {}),
      },
      orderBy: [{ isOfficialManufacturer: 'desc' }, { createdAt: 'desc' }],
      include: {
        machinery: {
          select: {
            id: true,
            name: true,
            slug: true,
            category: { select: { id: true, name: true } },
          },
        },
        manufacturer: { select: { id: true, name: true } },
      },
    });

    return { data };
  }

  async contributeMachinery(
    user: AuthenticatedUser,
    input: CreateMachineryInput & { submitForReview?: boolean },
  ) {
    const status = input.submitForReview
      ? MachineryKnowledgeStatus.UNDER_REVIEW
      : MachineryKnowledgeStatus.DRAFT;

    const created = await this.prisma.machinery.create({
      data: {
        categoryId: input.categoryId,
        subcategory: input.subcategory,
        name: input.name,
        slug: this.slugify(input.name),
        classification: input.classification,
        manufacturerId: input.manufacturerId ?? null,
        modelSummary: input.modelSummary ?? null,
        typicalEnvironment: input.typicalEnvironment,
        summary: input.summary,
        diagramUrl: input.diagramUrl ?? null,
        missingFieldsNotes: input.missingFieldsNotes ?? null,
        status,
        authorId: user.id,
      },
      include: { category: true },
    });

    await this.auditService.log({
      actorId: user.id,
      action: 'MACHINERY_CONTRIBUTION_SUBMITTED',
      entityType: 'Machinery',
      entityId: created.id,
      metadata: { status },
    });

    return created;
  }

  async submitResource(
    machineryId: string,
    user: AuthenticatedUser,
    input: {
      title: string;
      publisher: string;
      publicationDate?: string | null;
      resourceType: MachineryResourceType;
      sourceAuthority: ResourceSourceAuthority;
      sourceUrl: string;
      accessStatus: string;
      isOfficialManufacturer: boolean;
      sectionId?: string | null;
      manufacturerId?: string | null;
    },
  ) {
    const resource = await this.prisma.machineryResource.create({
      data: {
        machineryId: machineryId || null,
        sectionId: input.sectionId ?? null,
        manufacturerId: input.manufacturerId ?? null,
        title: input.title,
        publisher: input.publisher,
        publicationDate: input.publicationDate ?? null,
        resourceType: input.resourceType,
        sourceAuthority: input.sourceAuthority,
        sourceUrl: input.sourceUrl,
        accessStatus: input.accessStatus,
        isOfficialManufacturer: input.isOfficialManufacturer,
        verificationStatus: VerificationStatus.PENDING,
        status: MachineryKnowledgeStatus.UNDER_REVIEW,
        submittedById: user.id,
      },
    });

    await this.auditService.log({
      actorId: user.id,
      action: 'MACHINERY_RESOURCE_SUBMITTED',
      entityType: 'MachineryResource',
      entityId: resource.id,
    });

    return resource;
  }

  // ==================== ADMIN CMS METHODS ====================

  async adminListAll() {
    const data = await this.prisma.machinery.findMany({
      orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
      include: {
        category: { select: { id: true, code: true, name: true } },
        manufacturer: { select: { id: true, name: true } },
        author: { select: { id: true, fullName: true, email: true } },
        reviewer: { select: { id: true, fullName: true } },
        _count: { select: { components: true, sections: true, resources: true } },
      },
    });
    return { data };
  }

  async adminListResources() {
    const data = await this.prisma.machineryResource.findMany({
      orderBy: [{ verificationStatus: 'asc' }, { createdAt: 'desc' }],
      include: {
        machinery: { select: { id: true, name: true } },
        submittedBy: { select: { id: true, fullName: true, email: true } },
      },
    });
    return { data };
  }

  async createCategory(
    adminId: string,
    input: { code: string; name: string; description: string; displayOrder: number },
  ) {
    const cat = await this.prisma.machineryCategory.create({
      data: {
        code: input.code,
        name: input.name,
        slug: this.slugify(input.name),
        description: input.description,
        displayOrder: input.displayOrder,
      },
    });
    await this.auditService.log({
      actorId: adminId,
      action: 'MACHINERY_CATEGORY_CREATED',
      entityType: 'MachineryCategory',
      entityId: cat.id,
    });
    return cat;
  }

  async createManufacturer(
    adminId: string,
    input: {
      name: string;
      country?: string | null;
      website?: string | null;
      verificationNotes?: string | null;
    },
  ) {
    const mfr = await this.prisma.machineryManufacturer.create({
      data: {
        name: input.name,
        slug: this.slugify(input.name),
        country: input.country ?? null,
        website: input.website ?? null,
        verificationNotes: input.verificationNotes ?? null,
        isVerified: true,
      },
    });
    await this.auditService.log({
      actorId: adminId,
      action: 'MACHINERY_MANUFACTURER_CREATED',
      entityType: 'MachineryManufacturer',
      entityId: mfr.id,
    });
    return mfr;
  }

  async createModel(
    adminId: string,
    input: {
      manufacturerId: string;
      machineryId?: string | null;
      modelName: string;
      modelFamily?: string | null;
      classification?: string | null;
      sourceNotes?: string | null;
    },
  ) {
    const model = await this.prisma.machineryModel.create({
      data: {
        manufacturerId: input.manufacturerId,
        machineryId: input.machineryId ?? null,
        modelName: input.modelName,
        modelFamily: input.modelFamily ?? null,
        classification: input.classification ?? null,
        sourceNotes: input.sourceNotes ?? null,
        isVerified: true,
      },
    });
    await this.auditService.log({
      actorId: adminId,
      action: 'MACHINERY_MODEL_CREATED',
      entityType: 'MachineryModel',
      entityId: model.id,
    });
    return model;
  }

  async adminCreateMachinery(adminId: string, input: CreateMachineryInput) {
    const created = await this.prisma.machinery.create({
      data: {
        categoryId: input.categoryId,
        subcategory: input.subcategory,
        name: input.name,
        slug: this.slugify(input.name),
        classification: input.classification,
        manufacturerId: input.manufacturerId ?? null,
        modelSummary: input.modelSummary ?? null,
        typicalEnvironment: input.typicalEnvironment,
        summary: input.summary,
        diagramUrl: input.diagramUrl ?? null,
        missingFieldsNotes: input.missingFieldsNotes ?? null,
        status: MachineryKnowledgeStatus.DRAFT,
        authorId: adminId,
      },
    });

    await this.auditService.log({
      actorId: adminId,
      action: 'MACHINERY_CREATED_DRAFT',
      entityType: 'Machinery',
      entityId: created.id,
    });
    return created;
  }

  async bulkImportDrafts(
    adminId: string,
    items: Array<{
      categoryCode: string;
      subcategory: string;
      name: string;
      classification: string;
      typicalEnvironment: string;
      summary: string;
      missingFieldsNotes?: string;
    }>,
  ) {
    const cats = await this.prisma.machineryCategory.findMany();
    const catByCode = new Map(cats.map((c) => [c.code.toUpperCase(), c.id]));

    const createdIds: string[] = [];
    await this.prisma.$transaction(async (tx) => {
      for (const item of items) {
        const categoryId = catByCode.get(item.categoryCode.toUpperCase());
        if (!categoryId) {
          throw new BadRequestException(`Unknown category code: ${item.categoryCode}`);
        }
        const rec = await tx.machinery.create({
          data: {
            categoryId,
            subcategory: item.subcategory,
            name: item.name,
            slug: this.slugify(item.name),
            classification: item.classification,
            typicalEnvironment: item.typicalEnvironment,
            summary: item.summary,
            missingFieldsNotes:
              item.missingFieldsNotes ??
              'Bulk imported metadata shell — requires verification and OEM references prior to publication.',
            status: MachineryKnowledgeStatus.DRAFT,
            authorId: adminId,
          },
        });
        createdIds.push(rec.id);
      }

      await this.auditService.log(
        {
          actorId: adminId,
          action: 'MACHINERY_BULK_IMPORTED_DRAFTS',
          entityType: 'Machinery',
          entityId: createdIds[0] ?? 'bulk',
          metadata: { count: createdIds.length },
        },
        tx,
      );
    });

    return { importedCount: createdIds.length, ids: createdIds };
  }

  async adminUpdateMachinery(
    id: string,
    adminId: string,
    input: Partial<CreateMachineryInput> & { changeSummary?: string },
  ) {
    const existing = await this.prisma.machinery.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Machinery not found');

    const latestVersion = await this.prisma.knowledgeVersion.findFirst({
      where: { machineryId: id },
      orderBy: { versionNumber: 'desc' },
    });

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.machinery.update({
        where: { id },
        data: {
          ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
          ...(input.subcategory !== undefined ? { subcategory: input.subcategory } : {}),
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.classification !== undefined
            ? { classification: input.classification }
            : {}),
          ...(input.manufacturerId !== undefined
            ? { manufacturerId: input.manufacturerId }
            : {}),
          ...(input.modelSummary !== undefined ? { modelSummary: input.modelSummary } : {}),
          ...(input.typicalEnvironment !== undefined
            ? { typicalEnvironment: input.typicalEnvironment }
            : {}),
          ...(input.summary !== undefined ? { summary: input.summary } : {}),
          ...(input.diagramUrl !== undefined ? { diagramUrl: input.diagramUrl } : {}),
          ...(input.missingFieldsNotes !== undefined
            ? { missingFieldsNotes: input.missingFieldsNotes }
            : {}),
        },
      });

      await tx.knowledgeVersion.create({
        data: {
          machineryId: id,
          versionNumber: (latestVersion?.versionNumber ?? 0) + 1,
          editedById: adminId,
          changeSummary: input.changeSummary ?? 'Updated machinery metadata',
          snapshotJson: {
            name: updated.name,
            classification: updated.classification,
            summary: updated.summary,
          },
        },
      });

      return updated;
    });
  }

  async addComponent(
    machineryId: string,
    input: {
      name: string;
      subsystem: string;
      purpose: string;
      technicalNotes?: string | null;
      diagramLabel?: string | null;
      orderIndex: number;
    },
  ) {
    return this.prisma.machineryComponent.create({
      data: {
        machineryId,
        name: input.name,
        subsystem: input.subsystem,
        purpose: input.purpose,
        technicalNotes: input.technicalNotes ?? null,
        diagramLabel: input.diagramLabel ?? null,
        orderIndex: input.orderIndex,
      },
    });
  }

  async upsertSection(
    machineryId: string,
    input: {
      sectionType: MachinerySectionType;
      learningLevel: KnowledgeLearningLevel;
      title: string;
      content: string;
      engineeringNotes?: string | null;
      isGeneralEducational: boolean;
      orderIndex: number;
    },
  ) {
    return this.prisma.machineryKnowledgeSection.upsert({
      where: {
        machineryId_sectionType_learningLevel: {
          machineryId,
          sectionType: input.sectionType,
          learningLevel: input.learningLevel,
        },
      },
      update: {
        title: input.title,
        content: input.content,
        engineeringNotes: input.engineeringNotes ?? null,
        isGeneralEducational: input.isGeneralEducational,
        orderIndex: input.orderIndex,
      },
      create: {
        machineryId,
        sectionType: input.sectionType,
        learningLevel: input.learningLevel,
        title: input.title,
        content: input.content,
        engineeringNotes: input.engineeringNotes ?? null,
        isGeneralEducational: input.isGeneralEducational,
        orderIndex: input.orderIndex,
      },
    });
  }

  async linkSkill(machineryId: string, skillId: string, relevanceNotes?: string) {
    return this.prisma.machinerySkill.upsert({
      where: { machineryId_skillId: { machineryId, skillId } },
      update: { relevanceNotes: relevanceNotes ?? null },
      create: { machineryId, skillId, relevanceNotes: relevanceNotes ?? null },
    });
  }

  async linkTraining(machineryId: string, trainingOpportunityId: string, notes?: string) {
    return this.prisma.machineryTrainingLink.upsert({
      where: {
        machineryId_trainingOpportunityId: { machineryId, trainingOpportunityId },
      },
      update: { notes: notes ?? null },
      create: { machineryId, trainingOpportunityId, notes: notes ?? null },
    });
  }

  async reviewMachinery(
    id: string,
    reviewer: AuthenticatedUser,
    input: { decision: KnowledgeReviewDecision; notes: string; publishNow?: boolean },
  ) {
    const item = await this.prisma.machinery.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('Machinery profile not found');

    if (item.authorId === reviewer.id) {
      throw new ForbiddenException(
        'Authors and contributors cannot verify or approve their own submissions',
      );
    }

    const nextStatus =
      input.decision === KnowledgeReviewDecision.APPROVED
        ? input.publishNow
          ? MachineryKnowledgeStatus.PUBLISHED
          : MachineryKnowledgeStatus.VERIFIED
        : input.decision === KnowledgeReviewDecision.CHANGES_REQUESTED
          ? MachineryKnowledgeStatus.NEEDS_UPDATE
          : MachineryKnowledgeStatus.DRAFT;

    return this.prisma.$transaction(async (tx) => {
      await tx.knowledgeReview.create({
        data: {
          machineryId: id,
          reviewerId: reviewer.id,
          decision: input.decision,
          notes: input.notes,
        },
      });

      const updated = await tx.machinery.update({
        where: { id },
        data: {
          status: nextStatus,
          reviewerId: reviewer.id,
          reviewedAt: new Date(),
          verificationNotes: input.notes,
          ...(nextStatus === MachineryKnowledgeStatus.PUBLISHED
            ? { publishedAt: new Date() }
            : {}),
        },
      });

      await this.auditService.log(
        {
          actorId: reviewer.id,
          action: `MACHINERY_REVIEW_${input.decision}`,
          entityType: 'Machinery',
          entityId: id,
          metadata: { nextStatus, notes: input.notes },
        },
        tx,
      );

      return updated;
    });
  }

  async transitionStatus(
    id: string,
    admin: AuthenticatedUser,
    nextStatus: MachineryKnowledgeStatus,
  ) {
    const item = await this.prisma.machinery.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('Machinery profile not found');

    if (
      !canTransitionMachineryStatus(
        item.status as unknown as SharedStatus,
        nextStatus as unknown as SharedStatus,
      )
    ) {
      throw new BadRequestException(
        `Invalid machinery knowledge transition from ${item.status} to ${nextStatus}`,
      );
    }

    if (
      nextStatus === MachineryKnowledgeStatus.PUBLISHED &&
      item.status !== MachineryKnowledgeStatus.VERIFIED
    ) {
      throw new BadRequestException(
        'Machinery profile must be VERIFIED before it can be PUBLISHED',
      );
    }

    const updated = await this.prisma.machinery.update({
      where: { id },
      data: {
        status: nextStatus,
        ...(nextStatus === MachineryKnowledgeStatus.PUBLISHED
          ? { publishedAt: new Date() }
          : {}),
      },
    });

    await this.auditService.log({
      actorId: admin.id,
      action: 'MACHINERY_STATUS_UPDATED',
      entityType: 'Machinery',
      entityId: id,
      metadata: { from: item.status, to: nextStatus },
    });

    return updated;
  }

  async verifyResource(
    resourceId: string,
    admin: AuthenticatedUser,
    input: { approve: boolean },
  ) {
    const res = await this.prisma.machineryResource.findUnique({ where: { id: resourceId } });
    if (!res) throw new NotFoundException('Technical resource not found');
    if (res.submittedById === admin.id && input.approve) {
      throw new ForbiddenException('Submitters cannot verify their own technical resource');
    }

    const updated = await this.prisma.machineryResource.update({
      where: { id: resourceId },
      data: {
        verificationStatus: input.approve
          ? VerificationStatus.VERIFIED
          : VerificationStatus.REJECTED,
        status: input.approve
          ? MachineryKnowledgeStatus.PUBLISHED
          : MachineryKnowledgeStatus.ARCHIVED,
      },
    });

    await this.auditService.log({
      actorId: admin.id,
      action: input.approve ? 'MACHINERY_RESOURCE_VERIFIED' : 'MACHINERY_RESOURCE_REJECTED',
      entityType: 'MachineryResource',
      entityId: resourceId,
    });

    return updated;
  }
}

