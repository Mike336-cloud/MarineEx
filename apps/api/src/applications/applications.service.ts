import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ApplicationStatus,
  EngagementStatus,
  ModerationStatus,
  NotificationType,
  OpportunityStatus,
} from '@marinex/database';
import {
  ACTIVE_APPLICATION_STATUSES,
  ApplicationStatus as SharedAppStatus,
  canTransitionApplication,
  CreateApplicationInput,
} from '@marinex/shared';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { AuditService } from '../common/services/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ApplicationsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditService) private readonly auditService: AuditService,
    @Inject(NotificationsService) private readonly notificationsService: NotificationsService,
  ) {}

  async apply(opportunityId: string, candidateId: string, input: CreateApplicationInput) {
    const opp = await this.prisma.opportunity.findUnique({
      where: { id: opportunityId },
      include: { organisation: { select: { id: true, name: true } } },
    });

    if (!opp) throw new NotFoundException('Opportunity not found');
    if (
      opp.status !== OpportunityStatus.PUBLISHED ||
      opp.moderationStatus !== ModerationStatus.APPROVED
    ) {
      throw new BadRequestException('Applications are only accepted for published opportunities');
    }

    const existingActive = await this.prisma.application.findFirst({
      where: {
        opportunityId,
        candidateId,
        status: { in: ACTIVE_APPLICATION_STATUSES as unknown as ApplicationStatus[] },
      },
      select: { id: true },
    });

    if (existingActive) {
      throw new ConflictException('You already have an active application for this opportunity');
    }

    return this.prisma.$transaction(async (tx) => {
      const application = await tx.application.create({
        data: {
          opportunityId,
          candidateId,
          status: ApplicationStatus.SUBMITTED,
          coverNote: input.coverNote,
          relevantExperience: input.relevantExperience,
          availabilityNote: input.availabilityNote,
        },
      });

      await tx.proposal.create({
        data: {
          applicationId: application.id,
          proposedBudget: input.proposedBudget ?? null,
          currency: opp.currency,
          estimatedDuration: input.estimatedDuration ?? null,
          approachSummary: input.approachSummary ?? null,
        },
      });

      await this.notificationsService.notify(
        {
          userId: opp.createdById,
          type: NotificationType.APPLICATION_RECEIVED,
          title: 'New Application Received',
          body: `A candidate applied to "${opp.title}".`,
          linkUrl: `/employer/opportunities/${opp.id}/applications`,
        },
        tx,
      );

      await this.auditService.log(
        {
          actorId: candidateId,
          action: 'APPLICATION_SUBMITTED',
          entityType: 'Application',
          entityId: application.id,
          metadata: { opportunityId },
        },
        tx,
      );

      return tx.application.findUniqueOrThrow({
        where: { id: application.id },
        include: { proposal: true, opportunity: { select: { id: true, title: true } } },
      });
    });
  }

  async listMine(candidateId: string) {
    const data = await this.prisma.application.findMany({
      where: { candidateId },
      orderBy: { createdAt: 'desc' },
      include: {
        proposal: true,
        engagement: { select: { id: true, status: true } },
        opportunity: {
          include: {
            organisation: { select: { id: true, name: true, location: true } },
          },
        },
      },
    });
    return { data };
  }

  async listForOpportunity(opportunityId: string, user: AuthenticatedUser) {
    const opp = await this.prisma.opportunity.findUnique({ where: { id: opportunityId } });
    if (!opp) throw new NotFoundException('Opportunity not found');
    if (!user.organisationIds.includes(opp.organisationId)) {
      throw new ForbiddenException('You do not have access to applications for this opportunity');
    }

    const data = await this.prisma.application.findMany({
      where: { opportunityId },
      orderBy: { createdAt: 'desc' },
      include: {
        proposal: true,
        shortlist: true,
        engagement: { select: { id: true, status: true } },
        candidate: {
          select: {
            id: true,
            fullName: true,
            email: true,
            profile: {
              include: {
                skills: { include: { skill: true } },
                qualifications: true,
              },
            },
          },
        },
      },
    });
    return { opportunity: opp, data };
  }

  async listEmployerApplications(user: AuthenticatedUser, shortlistedOnly = false) {
    if (user.organisationIds.length === 0) return { data: [] };

    const data = await this.prisma.application.findMany({
      where: {
        opportunity: { organisationId: { in: user.organisationIds } },
        ...(shortlistedOnly ? { shortlist: { isNot: null } } : {}),
      },
      orderBy: { updatedAt: 'desc' },
      include: {
        proposal: true,
        shortlist: true,
        engagement: { select: { id: true, status: true } },
        opportunity: { select: { id: true, title: true, currency: true } },
        candidate: {
          select: {
            id: true,
            fullName: true,
            email: true,
            profile: {
              select: {
                headline: true,
                location: true,
                yearsExperience: true,
                verificationStatus: true,
              },
            },
          },
        },
      },
    });
    return { data };
  }

  async withdraw(applicationId: string, candidateId: string) {
    const app = await this.prisma.application.findUnique({ where: { id: applicationId } });
    if (!app) throw new NotFoundException('Application not found');
    if (app.candidateId !== candidateId) {
      throw new ForbiddenException('You can only withdraw your own application');
    }

    if (
      !canTransitionApplication(
        app.status as unknown as SharedAppStatus,
        SharedAppStatus.WITHDRAWN,
      )
    ) {
      throw new BadRequestException(
        `Cannot withdraw application in status ${app.status}`,
      );
    }

    const updated = await this.prisma.application.update({
      where: { id: applicationId },
      data: { status: ApplicationStatus.WITHDRAWN, decidedAt: new Date() },
    });

    await this.auditService.log({
      actorId: candidateId,
      action: 'APPLICATION_WITHDRAWN',
      entityType: 'Application',
      entityId: applicationId,
    });

    return updated;
  }

  async transitionByEmployer(
    applicationId: string,
    user: AuthenticatedUser,
    nextStatus: ApplicationStatus,
    options?: { offerTerms?: string; offerAmount?: number; notes?: string },
  ) {
    const app = await this.prisma.application.findUnique({
      where: { id: applicationId },
      include: {
        opportunity: true,
        proposal: true,
      },
    });
    if (!app) throw new NotFoundException('Application not found');
    if (!user.organisationIds.includes(app.opportunity.organisationId)) {
      throw new ForbiddenException('You do not own this opportunity');
    }

    if (
      nextStatus === ApplicationStatus.ACCEPTED ||
      nextStatus === ApplicationStatus.WITHDRAWN
    ) {
      throw new ForbiddenException('Only the candidate may accept an offer or withdraw');
    }

    if (
      !canTransitionApplication(
        app.status as unknown as SharedAppStatus,
        nextStatus as unknown as SharedAppStatus,
      )
    ) {
      throw new BadRequestException(
        `Invalid application status transition from ${app.status} to ${nextStatus}`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.application.update({
        where: { id: applicationId },
        data: {
          status: nextStatus,
          reviewedById: user.id,
          ...(nextStatus === ApplicationStatus.OFFERED
            ? {
                offerTerms:
                  options?.offerTerms ?? app.opportunity.deliverablesSummary,
                offerAmount:
                  options?.offerAmount ??
                  app.proposal?.proposedBudget ??
                  app.opportunity.compensationMin ??
                  null,
                offerCurrency: app.opportunity.currency,
              }
            : {}),
          ...(nextStatus === ApplicationStatus.REJECTED ? { decidedAt: new Date() } : {}),
        },
      });

      if (nextStatus === ApplicationStatus.SHORTLISTED) {
        await tx.shortlist.upsert({
          where: { applicationId },
          update: { notes: options?.notes ?? null },
          create: {
            opportunityId: app.opportunityId,
            applicationId,
            addedById: user.id,
            notes: options?.notes ?? 'Shortlisted for further review',
          },
        });
      }

      await this.notificationsService.notify(
        {
          userId: app.candidateId,
          type:
            nextStatus === ApplicationStatus.OFFERED
              ? NotificationType.OFFER_RECEIVED
              : NotificationType.APPLICATION_STATUS,
          title:
            nextStatus === ApplicationStatus.OFFERED
              ? 'Engagement Offer Received'
              : `Application Status: ${nextStatus.replace(/_/g, ' ')}`,
          body:
            nextStatus === ApplicationStatus.OFFERED
              ? `You received an offer for "${app.opportunity.title}".`
              : `Your application for "${app.opportunity.title}" moved to ${nextStatus.replace(/_/g, ' ')}.`,
          linkUrl: '/candidate/applications',
        },
        tx,
      );

      await this.auditService.log(
        {
          actorId: user.id,
          action: 'APPLICATION_STATUS_UPDATED',
          entityType: 'Application',
          entityId: applicationId,
          metadata: { from: app.status, to: nextStatus },
        },
        tx,
      );

      return updated;
    });
  }

  async respondToOffer(applicationId: string, candidateId: string, accept: boolean) {
    const app = await this.prisma.application.findUnique({
      where: { id: applicationId },
      include: {
        opportunity: true,
        proposal: true,
      },
    });

    if (!app) throw new NotFoundException('Application not found');
    if (app.candidateId !== candidateId) {
      throw new ForbiddenException('Only the applicant may respond to this offer');
    }
    if (app.status !== ApplicationStatus.OFFERED) {
      throw new BadRequestException('Application does not currently have an open offer');
    }

    if (!accept) {
      const declined = await this.prisma.application.update({
        where: { id: applicationId },
        data: { status: ApplicationStatus.REJECTED, decidedAt: new Date() },
      });
      await this.notificationsService.notify({
        userId: app.opportunity.createdById,
        type: NotificationType.APPLICATION_STATUS,
        title: 'Offer Declined',
        body: `A candidate declined your offer for "${app.opportunity.title}".`,
        linkUrl: `/employer/opportunities/${app.opportunityId}/applications`,
      });
      return { application: declined, engagement: null };
    }

    return this.prisma.$transaction(async (tx) => {
      const updatedApp = await tx.application.update({
        where: { id: applicationId },
        data: { status: ApplicationStatus.ACCEPTED, decidedAt: new Date() },
      });

      const engagement = await tx.engagement.create({
        data: {
          opportunityId: app.opportunityId,
          applicationId: app.id,
          organisationId: app.opportunity.organisationId,
          candidateId,
          title: app.opportunity.title,
          scope: app.offerTerms ?? app.opportunity.deliverablesSummary,
          agreedAmount:
            app.offerAmount ??
            app.proposal?.proposedBudget ??
            app.opportunity.compensationMin ??
            null,
          currency: app.offerCurrency ?? app.opportunity.currency,
          compensationType: app.opportunity.compensationType,
          status: EngagementStatus.ACTIVE,
        },
      });

      await this.notificationsService.notify(
        {
          userId: app.opportunity.createdById,
          type: NotificationType.ENGAGEMENT_UPDATE,
          title: 'Offer Accepted — Engagement Active',
          body: `Your offer for "${app.opportunity.title}" was accepted. Engagement created.`,
          linkUrl: `/employer/engagements/${engagement.id}`,
        },
        tx,
      );

      await this.auditService.log(
        {
          actorId: candidateId,
          action: 'OFFER_ACCEPTED_ENGAGEMENT_CREATED',
          entityType: 'Engagement',
          entityId: engagement.id,
          metadata: { applicationId },
        },
        tx,
      );

      return { application: updatedApp, engagement };
    });
  }
}

