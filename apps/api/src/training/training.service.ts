import crypto from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  NotificationType,
  Prisma,
  TrainingApplicationStatus,
  TrainingCompletionStatus,
  TrainingDeliveryMode,
  TrainingOpportunityStatus,
} from '@marinex/database';
import { CreateTrainingOpportunityInput } from '@marinex/shared';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { AuditService } from '../common/services/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TrainingService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditService) private readonly auditService: AuditService,
    @Inject(NotificationsService) private readonly notificationsService: NotificationsService,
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
    deliveryMode?: TrainingDeliveryMode;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.min(50, Math.max(1, params.limit ?? 12));
    const where: Prisma.TrainingOpportunityWhereInput = {
      status: TrainingOpportunityStatus.PUBLISHED,
      ...(params.deliveryMode ? { deliveryMode: params.deliveryMode } : {}),
      ...(params.search
        ? {
            OR: [
              { title: { contains: params.search, mode: 'insensitive' } },
              { description: { contains: params.search, mode: 'insensitive' } },
              { location: { contains: params.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.trainingOpportunity.findMany({
        where,
        orderBy: { startDate: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          provider: {
            include: {
              organisation: {
                select: { id: true, name: true, location: true, verificationStatus: true, isDemo: true },
              },
            },
          },
          _count: { select: { applications: true } },
        },
      }),
      this.prisma.trainingOpportunity.count({ where }),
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

  async getDetail(idOrSlug: string, viewer?: AuthenticatedUser) {
    const item = await this.prisma.trainingOpportunity.findFirst({
      where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
      include: {
        provider: {
          include: {
            organisation: {
              select: { id: true, name: true, location: true, description: true, verificationStatus: true },
            },
          },
        },
        _count: { select: { applications: true } },
      },
    });
    if (!item) throw new NotFoundException('Training opportunity not found');

    let myApplication = null;
    if (viewer) {
      myApplication = await this.prisma.trainingApplication.findUnique({
        where: {
          trainingOpportunityId_applicantId: {
            trainingOpportunityId: item.id,
            applicantId: viewer.id,
          },
        },
      });
    }

    return { ...item, myApplication };
  }

  async listProviderWorkspace(user: AuthenticatedUser) {
    const provider = await this.prisma.trainingProvider.findFirst({
      where: { organisationId: { in: user.organisationIds } },
      include: {
        organisation: true,
        opportunities: {
          orderBy: { createdAt: 'desc' },
          include: {
            applications: {
              include: {
                applicant: { select: { id: true, fullName: true, email: true } },
              },
            },
            records: {
              include: {
                trainee: { select: { id: true, fullName: true, email: true } },
              },
            },
          },
        },
      },
    });
    return { provider };
  }

  async listCandidateTraining(userId: string) {
    const [applications, records] = await Promise.all([
      this.prisma.trainingApplication.findMany({
        where: { applicantId: userId },
        orderBy: { createdAt: 'desc' },
        include: {
          trainingOpportunity: {
            include: {
              provider: { include: { organisation: { select: { name: true } } } },
            },
          },
        },
      }),
      this.prisma.trainingRecord.findMany({
        where: { traineeId: userId },
        orderBy: { createdAt: 'desc' },
        include: {
          trainingOpportunity: {
            include: {
              provider: { include: { organisation: { select: { name: true } } } },
            },
          },
        },
      }),
    ]);

    return { applications, records };
  }

  async createOpportunity(user: AuthenticatedUser, input: CreateTrainingOpportunityInput) {
    let provider = await this.prisma.trainingProvider.findFirst({
      where: { organisationId: { in: user.organisationIds } },
    });

    if (!provider && user.organisationIds[0]) {
      provider = await this.prisma.trainingProvider.create({
        data: {
          organisationId: user.organisationIds[0],
          accreditationNotes: 'Pending training provider review.',
          specialties: 'Maritime Technical Skills',
        },
      });
    }

    if (!provider) {
      throw new ForbiddenException('Training provider organisation membership required');
    }

    return this.prisma.trainingOpportunity.create({
      data: {
        providerId: provider.id,
        title: input.title,
        slug: this.slugify(input.title),
        description: input.description,
        requirements: input.requirements,
        location: input.location,
        deliveryMode: input.deliveryMode,
        startDate: new Date(input.startDate),
        endDate: new Date(input.endDate),
        capacity: input.capacity,
        feeAmount: input.feeAmount,
        currency: input.currency,
        status: TrainingOpportunityStatus.PUBLISHED,
      },
    });
  }

  async apply(trainingOpportunityId: string, userId: string, motivation: string) {
    const trn = await this.prisma.trainingOpportunity.findUnique({
      where: { id: trainingOpportunityId },
      include: { provider: true },
    });
    if (!trn) throw new NotFoundException('Training opportunity not found');
    if (trn.status !== TrainingOpportunityStatus.PUBLISHED) {
      throw new BadRequestException('Training opportunity is not open for applications');
    }

    const existing = await this.prisma.trainingApplication.findUnique({
      where: {
        trainingOpportunityId_applicantId: {
          trainingOpportunityId,
          applicantId: userId,
        },
      },
    });
    if (existing) {
      throw new ConflictException('You have already applied for this training opportunity');
    }

    return this.prisma.trainingApplication.create({
      data: {
        trainingOpportunityId,
        applicantId: userId,
        motivation,
        status: TrainingApplicationStatus.APPLIED,
      },
    });
  }

  async decideApplication(
    appId: string,
    user: AuthenticatedUser,
    status: TrainingApplicationStatus,
  ) {
    const app = await this.prisma.trainingApplication.findUnique({
      where: { id: appId },
      include: {
        trainingOpportunity: { include: { provider: true } },
      },
    });
    if (!app) throw new NotFoundException('Training application not found');
    if (!user.organisationIds.includes(app.trainingOpportunity.provider.organisationId)) {
      throw new ForbiddenException('You do not own this training opportunity');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.trainingApplication.update({
        where: { id: appId },
        data: { status },
      });

      if (status === TrainingApplicationStatus.ADMITTED) {
        await tx.trainingRecord.upsert({
          where: {
            trainingOpportunityId_traineeId: {
              trainingOpportunityId: app.trainingOpportunityId,
              traineeId: app.applicantId,
            },
          },
          update: {},
          create: {
            trainingOpportunityId: app.trainingOpportunityId,
            traineeId: app.applicantId,
            recordedById: user.id,
            completionStatus: TrainingCompletionStatus.ENROLLED,
          },
        });
      }

      await this.notificationsService.notify(
        {
          userId: app.applicantId,
          type: NotificationType.TRAINING_UPDATE,
          title: `Training Application ${status}`,
          body: `Your application for "${app.trainingOpportunity.title}" is now ${status}.`,
          linkUrl: `/training/${app.trainingOpportunityId}`,
        },
        tx,
      );

      return updated;
    });
  }

  async recordCompletion(
    trainingOpportunityId: string,
    user: AuthenticatedUser,
    input: { traineeId: string; certificateRef?: string; notes?: string },
  ) {
    const trn = await this.prisma.trainingOpportunity.findUnique({
      where: { id: trainingOpportunityId },
      include: { provider: true },
    });
    if (!trn) throw new NotFoundException('Training opportunity not found');
    if (!user.organisationIds.includes(trn.provider.organisationId)) {
      throw new ForbiddenException('You do not own this training opportunity');
    }

    const record = await this.prisma.trainingRecord.upsert({
      where: {
        trainingOpportunityId_traineeId: {
          trainingOpportunityId,
          traineeId: input.traineeId,
        },
      },
      update: {
        completionStatus: TrainingCompletionStatus.COMPLETED,
        completedAt: new Date(),
        certificateRef: input.certificateRef ?? null,
        notes: input.notes ?? null,
        recordedById: user.id,
      },
      create: {
        trainingOpportunityId,
        traineeId: input.traineeId,
        recordedById: user.id,
        completionStatus: TrainingCompletionStatus.COMPLETED,
        completedAt: new Date(),
        certificateRef: input.certificateRef ?? null,
        notes: input.notes ?? null,
      },
    });

    await this.notificationsService.notify({
      userId: input.traineeId,
      type: NotificationType.TRAINING_UPDATE,
      title: 'Training Completion Recorded',
      body: `Completion recorded for "${trn.title}".`,
      linkUrl: `/training/${trainingOpportunityId}`,
    });

    await this.auditService.log({
      actorId: user.id,
      action: 'TRAINING_COMPLETION_RECORDED',
      entityType: 'TrainingRecord',
      entityId: record.id,
    });

    return record;
  }
}

