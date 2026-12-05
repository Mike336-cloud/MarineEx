import crypto from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ModerationStatus,
  OpportunityStatus,
  OpportunityType,
  Prisma,
  WorkMode,
} from '@marinex/database';
import {
  canTransitionOpportunity,
  CreateOpportunityInput,
  OpportunityStatus as SharedOppStatus,
} from '@marinex/shared';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { AuditService } from '../common/services/audit.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class OpportunitiesService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditService) private readonly auditService: AuditService,
  ) {}

  private slugify(title: string): string {
    return (
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 60) +
      '-' +
      crypto.randomBytes(3).toString('hex')
    );
  }

  async listPublic(params: {
    search?: string;
    opportunityType?: OpportunityType;
    workMode?: WorkMode;
    location?: string;
    skill?: string;
    sort?: 'newest' | 'deadline';
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.min(50, Math.max(1, params.limit ?? 12));

    const where: Prisma.OpportunityWhereInput = {
      status: OpportunityStatus.PUBLISHED,
      moderationStatus: ModerationStatus.APPROVED,
      ...(params.opportunityType ? { opportunityType: params.opportunityType } : {}),
      ...(params.workMode ? { workMode: params.workMode } : {}),
      ...(params.location
        ? { location: { contains: params.location, mode: 'insensitive' } }
        : {}),
      ...(params.skill
        ? {
            skills: {
              some: {
                skill: {
                  OR: [
                    { slug: params.skill },
                    { name: { contains: params.skill, mode: 'insensitive' } },
                  ],
                },
              },
            },
          }
        : {}),
      ...(params.search
        ? {
            OR: [
              { title: { contains: params.search, mode: 'insensitive' } },
              { description: { contains: params.search, mode: 'insensitive' } },
              { organisation: { name: { contains: params.search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const orderBy: Prisma.OpportunityOrderByWithRelationInput =
      params.sort === 'deadline' ? { applicationDeadline: 'asc' } : { createdAt: 'desc' };

    const [items, total] = await Promise.all([
      this.prisma.opportunity.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          organisation: {
            select: { id: true, name: true, slug: true, location: true, verificationStatus: true, isDemo: true },
          },
          skills: { include: { skill: true } },
          _count: { select: { applications: true } },
        },
      }),
      this.prisma.opportunity.count({ where }),
    ]);

    return {
      data: items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async getDetail(idOrSlug: string, viewer?: AuthenticatedUser) {
    const opp = await this.prisma.opportunity.findFirst({
      where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
      include: {
        organisation: {
          select: {
            id: true,
            name: true,
            slug: true,
            location: true,
            type: true,
            description: true,
            verificationStatus: true,
            isDemo: true,
          },
        },
        skills: { include: { skill: true } },
        attachments: true,
        _count: { select: { applications: true } },
      },
    });

    if (!opp) {
      throw new NotFoundException('Opportunity not found');
    }

    const isOwner = Boolean(viewer && viewer.organisationIds.includes(opp.organisationId));
    const isAdmin = viewer?.role === 'ADMIN';
    if (
      (opp.status !== OpportunityStatus.PUBLISHED ||
        opp.moderationStatus !== ModerationStatus.APPROVED) &&
      !isOwner &&
      !isAdmin
    ) {
      throw new ForbiddenException('This opportunity is not publicly available');
    }

    let isSaved = false;
    let myApplicationId: string | null = null;
    if (viewer) {
      const [saved, app] = await Promise.all([
        this.prisma.savedOpportunity.findUnique({
          where: { userId_opportunityId: { userId: viewer.id, opportunityId: opp.id } },
        }),
        this.prisma.application.findFirst({
          where: { opportunityId: opp.id, candidateId: viewer.id },
          orderBy: { createdAt: 'desc' },
          select: { id: true },
        }),
      ]);
      isSaved = Boolean(saved);
      myApplicationId = app?.id ?? null;
    }

    return { ...opp, isSaved, myApplicationId };
  }

  async listEmployerOpportunities(user: AuthenticatedUser) {
    if (user.organisationIds.length === 0) {
      return { data: [] };
    }
    const data = await this.prisma.opportunity.findMany({
      where: { organisationId: { in: user.organisationIds } },
      orderBy: { createdAt: 'desc' },
      include: {
        organisation: { select: { id: true, name: true } },
        skills: { include: { skill: true } },
        _count: { select: { applications: true } },
      },
    });
    return { data };
  }

  async create(
    user: AuthenticatedUser,
    input: CreateOpportunityInput & { organisationId?: string },
  ) {
    const orgId = input.organisationId ?? user.organisationIds[0];
    if (!orgId || !user.organisationIds.includes(orgId)) {
      throw new ForbiddenException('You must belong to an organisation to post an opportunity');
    }

    if (
      input.compensationMin !== null &&
      input.compensationMin !== undefined &&
      input.compensationMax !== null &&
      input.compensationMax !== undefined &&
      input.compensationMax < input.compensationMin
    ) {
      throw new BadRequestException('Maximum compensation cannot be lower than minimum compensation');
    }

    const status = input.publishNow ? OpportunityStatus.PUBLISHED : OpportunityStatus.DRAFT;

    return this.prisma.$transaction(async (tx) => {
      const opp = await tx.opportunity.create({
        data: {
          organisationId: orgId,
          createdById: user.id,
          title: input.title,
          slug: this.slugify(input.title),
          description: input.description,
          opportunityType: input.opportunityType,
          location: input.location,
          workMode: input.workMode,
          duration: input.duration,
          schedule: input.schedule,
          compensationType: input.compensationType,
          compensationMin: input.compensationMin ?? null,
          compensationMax: input.compensationMax ?? null,
          currency: input.currency,
          applicationDeadline: new Date(input.applicationDeadline),
          qualificationRequirements: input.qualificationRequirements,
          deliverablesSummary: input.deliverablesSummary,
          supervisionRequirements: input.supervisionRequirements,
          safetyRequirements: input.safetyRequirements,
          status,
          publishedAt: status === OpportunityStatus.PUBLISHED ? new Date() : null,
          skills: {
            create: input.skillIds.map((skillId) => ({ skillId, isRequired: true })),
          },
        },
        include: {
          skills: { include: { skill: true } },
          organisation: { select: { id: true, name: true } },
        },
      });

      await this.auditService.log(
        {
          actorId: user.id,
          action: 'OPPORTUNITY_CREATED',
          entityType: 'Opportunity',
          entityId: opp.id,
          metadata: { status },
        },
        tx,
      );

      return opp;
    });
  }

  async update(
    id: string,
    user: AuthenticatedUser,
    input: Partial<CreateOpportunityInput>,
  ) {
    const existing = await this.prisma.opportunity.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Opportunity not found');
    if (!user.organisationIds.includes(existing.organisationId)) {
      throw new ForbiddenException('You do not own this opportunity');
    }

    return this.prisma.$transaction(async (tx) => {
      if (input.skillIds) {
        await tx.opportunitySkill.deleteMany({ where: { opportunityId: id } });
        await tx.opportunitySkill.createMany({
          data: input.skillIds.map((skillId) => ({
            opportunityId: id,
            skillId,
            isRequired: true,
          })),
        });
      }

      return tx.opportunity.update({
        where: { id },
        data: {
          ...(input.title !== undefined ? { title: input.title } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.opportunityType !== undefined
            ? { opportunityType: input.opportunityType }
            : {}),
          ...(input.location !== undefined ? { location: input.location } : {}),
          ...(input.workMode !== undefined ? { workMode: input.workMode } : {}),
          ...(input.duration !== undefined ? { duration: input.duration } : {}),
          ...(input.schedule !== undefined ? { schedule: input.schedule } : {}),
          ...(input.compensationType !== undefined
            ? { compensationType: input.compensationType }
            : {}),
          ...(input.compensationMin !== undefined
            ? { compensationMin: input.compensationMin }
            : {}),
          ...(input.compensationMax !== undefined
            ? { compensationMax: input.compensationMax }
            : {}),
          ...(input.currency !== undefined ? { currency: input.currency } : {}),
          ...(input.applicationDeadline !== undefined
            ? { applicationDeadline: new Date(input.applicationDeadline) }
            : {}),
          ...(input.qualificationRequirements !== undefined
            ? { qualificationRequirements: input.qualificationRequirements }
            : {}),
          ...(input.deliverablesSummary !== undefined
            ? { deliverablesSummary: input.deliverablesSummary }
            : {}),
          ...(input.supervisionRequirements !== undefined
            ? { supervisionRequirements: input.supervisionRequirements }
            : {}),
          ...(input.safetyRequirements !== undefined
            ? { safetyRequirements: input.safetyRequirements }
            : {}),
        },
        include: {
          skills: { include: { skill: true } },
          organisation: { select: { id: true, name: true } },
        },
      });
    });
  }

  async transitionStatus(
    id: string,
    user: AuthenticatedUser,
    nextStatus: OpportunityStatus,
  ) {
    const existing = await this.prisma.opportunity.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Opportunity not found');
    if (!user.organisationIds.includes(existing.organisationId)) {
      throw new ForbiddenException('You do not own this opportunity');
    }

    if (
      !canTransitionOpportunity(
        existing.status as unknown as SharedOppStatus,
        nextStatus as unknown as SharedOppStatus,
      )
    ) {
      throw new BadRequestException(
        `Invalid opportunity status transition from ${existing.status} to ${nextStatus}`,
      );
    }

    const updated = await this.prisma.opportunity.update({
      where: { id },
      data: {
        status: nextStatus,
        ...(nextStatus === OpportunityStatus.PUBLISHED && !existing.publishedAt
          ? { publishedAt: new Date() }
          : {}),
      },
    });

    await this.auditService.log({
      actorId: user.id,
      action: 'OPPORTUNITY_STATUS_CHANGED',
      entityType: 'Opportunity',
      entityId: id,
      metadata: { from: existing.status, to: nextStatus },
    });

    return updated;
  }

  async toggleSave(opportunityId: string, userId: string) {
    const opp = await this.prisma.opportunity.findUnique({
      where: { id: opportunityId },
      select: { id: true },
    });
    if (!opp) throw new NotFoundException('Opportunity not found');

    const existing = await this.prisma.savedOpportunity.findUnique({
      where: { userId_opportunityId: { userId, opportunityId } },
    });

    if (existing) {
      await this.prisma.savedOpportunity.delete({ where: { id: existing.id } });
      return { saved: false };
    }

    await this.prisma.savedOpportunity.create({
      data: { userId, opportunityId },
    });
    return { saved: true };
  }

  async listSaved(userId: string) {
    const data = await this.prisma.savedOpportunity.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        opportunity: {
          include: {
            organisation: { select: { id: true, name: true, location: true } },
            skills: { include: { skill: true } },
          },
        },
      },
    });
    return { data };
  }
}

