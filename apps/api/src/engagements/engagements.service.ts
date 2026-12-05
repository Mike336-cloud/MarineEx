import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DeliverableStatus,
  EngagementStatus,
  MilestoneStatus,
  NotificationType,
  PaymentStatus,
} from '@marinex/database';
import {
  canTransitionEngagement,
  EngagementStatus as SharedEngStatus,
} from '@marinex/shared';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { AuditService } from '../common/services/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class EngagementsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditService) private readonly auditService: AuditService,
    @Inject(NotificationsService) private readonly notificationsService: NotificationsService,
  ) {}

  private async loadAuthorized(id: string, user: AuthenticatedUser) {
    const engagement = await this.prisma.engagement.findUnique({
      where: { id },
      include: {
        organisation: { select: { id: true, name: true, location: true } },
        candidate: { select: { id: true, fullName: true, email: true } },
        opportunity: { select: { id: true, title: true, createdById: true } },
        milestones: { orderBy: { orderIndex: 'asc' } },
        deliverables: { orderBy: { createdAt: 'desc' } },
        reviews: {
          include: { reviewer: { select: { id: true, fullName: true } } },
        },
        disputes: { orderBy: { createdAt: 'desc' } },
        paymentRecords: { orderBy: { recordedAt: 'asc' } },
      },
    });
    if (!engagement) throw new NotFoundException('Engagement not found');

    const isCandidate = engagement.candidateId === user.id;
    const isEmployer = user.organisationIds.includes(engagement.organisationId);
    const isAdmin = user.role === 'ADMIN';

    if (!isCandidate && !isEmployer && !isAdmin) {
      throw new ForbiddenException('You do not have access to this engagement');
    }

    return { engagement, isCandidate, isEmployer, isAdmin };
  }

  async listMine(user: AuthenticatedUser) {
    const data = await this.prisma.engagement.findMany({
      where: {
        OR: [
          { candidateId: user.id },
          ...(user.organisationIds.length > 0
            ? [{ organisationId: { in: user.organisationIds } }]
            : []),
        ],
      },
      orderBy: { updatedAt: 'desc' },
      include: {
        organisation: { select: { id: true, name: true } },
        candidate: { select: { id: true, fullName: true } },
        opportunity: { select: { id: true, title: true } },
        _count: { select: { milestones: true, deliverables: true } },
      },
    });
    return { data };
  }

  async getDetail(id: string, user: AuthenticatedUser) {
    const { engagement } = await this.loadAuthorized(id, user);
    return engagement;
  }

  async acceptPending(id: string, user: AuthenticatedUser) {
    const { engagement, isCandidate } = await this.loadAuthorized(id, user);
    if (!isCandidate) {
      throw new ForbiddenException('Only the assigned candidate can accept a pending engagement');
    }
    if (
      !canTransitionEngagement(
        engagement.status as unknown as SharedEngStatus,
        SharedEngStatus.ACTIVE,
      )
    ) {
      throw new BadRequestException(
        `Cannot accept engagement in status ${engagement.status}`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.engagement.update({
        where: { id },
        data: { status: EngagementStatus.ACTIVE },
      });
      await this.auditService.log(
        {
          actorId: user.id,
          action: 'ENGAGEMENT_ACCEPTED',
          entityType: 'Engagement',
          entityId: id,
        },
        tx,
      );
      return updated;
    });
  }

  async createMilestone(
    id: string,
    user: AuthenticatedUser,
    input: { title: string; description: string; dueDate?: string | null; amount?: number | null },
  ) {
    const { engagement, isEmployer } = await this.loadAuthorized(id, user);
    if (!isEmployer) {
      throw new ForbiddenException('Only the owning employer can create milestones');
    }
    if (
      engagement.status === EngagementStatus.COMPLETED ||
      engagement.status === EngagementStatus.CANCELLED
    ) {
      throw new BadRequestException('Cannot add milestones to a closed engagement');
    }

    const nextIndex = engagement.milestones.length + 1;

    return this.prisma.$transaction(async (tx) => {
      const milestone = await tx.engagementMilestone.create({
        data: {
          engagementId: id,
          title: input.title,
          description: input.description,
          dueDate: input.dueDate ? new Date(input.dueDate) : null,
          amount: input.amount ?? null,
          orderIndex: nextIndex,
          status: MilestoneStatus.IN_PROGRESS,
        },
      });

      if (input.amount && input.amount > 0) {
        await tx.paymentRecord.create({
          data: {
            engagementId: id,
            milestoneId: milestone.id,
            amount: input.amount,
            currency: engagement.currency,
            status: PaymentStatus.PLANNED,
            referenceCode: `MS-${nextIndex}-${id.slice(-6).toUpperCase()}`,
          },
        });
      }

      await this.notificationsService.notify(
        {
          userId: engagement.candidateId,
          type: NotificationType.ENGAGEMENT_UPDATE,
          title: 'New Engagement Milestone Created',
          body: `Milestone "${input.title}" was added to "${engagement.title}".`,
          linkUrl: `/candidate/engagements/${id}`,
        },
        tx,
      );

      await this.auditService.log(
        {
          actorId: user.id,
          action: 'MILESTONE_CREATED',
          entityType: 'EngagementMilestone',
          entityId: milestone.id,
          metadata: { engagementId: id },
        },
        tx,
      );

      return milestone;
    });
  }

  async submitDeliverable(
    id: string,
    user: AuthenticatedUser,
    input: {
      milestoneId?: string | null;
      title: string;
      description: string;
      artifactUrl?: string | null;
    },
  ) {
    const { engagement, isCandidate } = await this.loadAuthorized(id, user);
    if (!isCandidate) {
      throw new ForbiddenException('Only the assigned candidate can submit deliverables');
    }

    if (
      !canTransitionEngagement(
        engagement.status as unknown as SharedEngStatus,
        SharedEngStatus.SUBMITTED_FOR_REVIEW,
      )
    ) {
      throw new BadRequestException(
        `Cannot submit deliverables when engagement is ${engagement.status}`,
      );
    }

    const milestoneId = input.milestoneId ? input.milestoneId : null;

    return this.prisma.$transaction(async (tx) => {
      const deliverable = await tx.deliverable.create({
        data: {
          engagementId: id,
          milestoneId,
          submittedById: user.id,
          title: input.title,
          description: input.description,
          artifactUrl: input.artifactUrl || null,
          status: DeliverableStatus.SUBMITTED,
        },
      });

      if (milestoneId) {
        await tx.engagementMilestone.updateMany({
          where: { id: milestoneId, engagementId: id },
          data: { status: MilestoneStatus.SUBMITTED },
        });
      }

      await tx.engagement.update({
        where: { id },
        data: { status: EngagementStatus.SUBMITTED_FOR_REVIEW },
      });

      await this.notificationsService.notify(
        {
          userId: engagement.opportunity.createdById,
          type: NotificationType.ENGAGEMENT_UPDATE,
          title: 'Deliverable Submitted for Review',
          body: `${user.fullName} submitted "${input.title}" for "${engagement.title}".`,
          linkUrl: `/employer/engagements/${id}`,
        },
        tx,
      );

      await this.auditService.log(
        {
          actorId: user.id,
          action: 'DELIVERABLE_SUBMITTED',
          entityType: 'Deliverable',
          entityId: deliverable.id,
          metadata: { engagementId: id },
        },
        tx,
      );

      return deliverable;
    });
  }

  async requestRevision(
    id: string,
    user: AuthenticatedUser,
    input: { deliverableId?: string; reviewNotes: string },
  ) {
    const { engagement, isEmployer } = await this.loadAuthorized(id, user);
    if (!isEmployer) {
      throw new ForbiddenException('Only the owning employer can request revisions');
    }

    if (
      !canTransitionEngagement(
        engagement.status as unknown as SharedEngStatus,
        SharedEngStatus.REVISION_REQUESTED,
      )
    ) {
      throw new BadRequestException(
        `Cannot request revision when engagement is ${engagement.status}`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const targetDeliverableId =
        input.deliverableId ?? engagement.deliverables[0]?.id ?? null;

      if (targetDeliverableId) {
        const updatedDel = await tx.deliverable.update({
          where: { id: targetDeliverableId },
          data: {
            status: DeliverableStatus.REVISION_REQUESTED,
            reviewNotes: input.reviewNotes,
            reviewedById: user.id,
            reviewedAt: new Date(),
          },
        });
        if (updatedDel.milestoneId) {
          await tx.engagementMilestone.update({
            where: { id: updatedDel.milestoneId },
            data: { status: MilestoneStatus.REVISION_REQUESTED },
          });
        }
      }

      const updated = await tx.engagement.update({
        where: { id },
        data: { status: EngagementStatus.REVISION_REQUESTED },
      });

      await this.notificationsService.notify(
        {
          userId: engagement.candidateId,
          type: NotificationType.ENGAGEMENT_UPDATE,
          title: 'Revision Requested',
          body: `Revision requested on "${engagement.title}": ${input.reviewNotes}`,
          linkUrl: `/candidate/engagements/${id}`,
        },
        tx,
      );

      await this.auditService.log(
        {
          actorId: user.id,
          action: 'ENGAGEMENT_REVISION_REQUESTED',
          entityType: 'Engagement',
          entityId: id,
          metadata: { reviewNotes: input.reviewNotes },
        },
        tx,
      );

      return updated;
    });
  }

  async approveCompletion(id: string, user: AuthenticatedUser, reviewNotes?: string) {
    const { engagement, isEmployer } = await this.loadAuthorized(id, user);
    if (!isEmployer) {
      throw new ForbiddenException('Only the owning employer can approve completion');
    }

    if (
      !canTransitionEngagement(
        engagement.status as unknown as SharedEngStatus,
        SharedEngStatus.COMPLETED,
      )
    ) {
      throw new BadRequestException(
        `Cannot mark engagement completed from status ${engagement.status}`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.deliverable.updateMany({
        where: { engagementId: id, status: { not: DeliverableStatus.APPROVED } },
        data: {
          status: DeliverableStatus.APPROVED,
          reviewNotes: reviewNotes ?? 'Approved on engagement completion',
          reviewedById: user.id,
          reviewedAt: new Date(),
        },
      });

      await tx.engagementMilestone.updateMany({
        where: { engagementId: id },
        data: { status: MilestoneStatus.APPROVED },
      });

      await tx.paymentRecord.updateMany({
        where: { engagementId: id, status: { not: PaymentStatus.CANCELLED } },
        data: { status: PaymentStatus.SETTLED },
      });

      const updated = await tx.engagement.update({
        where: { id },
        data: { status: EngagementStatus.COMPLETED, completedAt: new Date() },
      });

      await this.notificationsService.notify(
        {
          userId: engagement.candidateId,
          type: NotificationType.ENGAGEMENT_UPDATE,
          title: 'Engagement Completed',
          body: `"${engagement.title}" was marked completed. You can now leave a review.`,
          linkUrl: `/candidate/engagements/${id}`,
        },
        tx,
      );

      await this.auditService.log(
        {
          actorId: user.id,
          action: 'ENGAGEMENT_COMPLETED',
          entityType: 'Engagement',
          entityId: id,
        },
        tx,
      );

      return updated;
    });
  }

  async submitReview(
    id: string,
    user: AuthenticatedUser,
    input: { rating: number; comment: string },
  ) {
    const { engagement, isCandidate, isEmployer } = await this.loadAuthorized(id, user);
    if (!isCandidate && !isEmployer) {
      throw new ForbiddenException('Only engagement participants can submit a review');
    }
    if (engagement.status !== EngagementStatus.COMPLETED) {
      throw new BadRequestException('Reviews can only be submitted after engagement completion');
    }

    const existing = await this.prisma.review.findUnique({
      where: { engagementId_reviewerId: { engagementId: id, reviewerId: user.id } },
    });
    if (existing) {
      throw new ConflictException('You have already reviewed this engagement');
    }

    return this.prisma.review.create({
      data: {
        engagementId: id,
        reviewerId: user.id,
        revieweeUserId: isEmployer ? engagement.candidateId : null,
        revieweeOrgId: isCandidate ? engagement.organisationId : null,
        rating: input.rating,
        comment: input.comment,
      },
    });
  }

  async raiseDispute(
    id: string,
    user: AuthenticatedUser,
    input: { reason: string; details: string },
  ) {
    const { engagement, isCandidate, isEmployer } = await this.loadAuthorized(id, user);
    if (!isCandidate && !isEmployer) {
      throw new ForbiddenException('Only engagement participants can raise a dispute');
    }
    if (
      !canTransitionEngagement(
        engagement.status as unknown as SharedEngStatus,
        SharedEngStatus.DISPUTED,
      )
    ) {
      throw new BadRequestException(
        `Cannot dispute engagement in status ${engagement.status}`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const dispute = await tx.dispute.create({
        data: {
          engagementId: id,
          raisedById: user.id,
          reason: input.reason,
          details: input.details,
        },
      });

      await tx.engagement.update({
        where: { id },
        data: { status: EngagementStatus.DISPUTED },
      });

      await this.auditService.log(
        {
          actorId: user.id,
          action: 'DISPUTE_RAISED',
          entityType: 'Dispute',
          entityId: dispute.id,
          metadata: { engagementId: id, reason: input.reason },
        },
        tx,
      );

      return dispute;
    });
  }
}

