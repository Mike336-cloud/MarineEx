import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  KnowledgeAccessScope,
  KnowledgeReviewStatus,
  NotificationType,
  OrganisationType,
  Prisma,
  SensitivityLevel,
  ServiceAssignmentStatus,
  ServiceRequestStatus,
} from '@marinex/database';
import {
  canTransitionServiceRequest,
  CreateTechnicalServiceRequestInput,
  ServiceRequestStatus as SharedReqStatus,
} from '@marinex/shared';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { AuditService } from '../common/services/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TechnicalServicesService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditService) private readonly auditService: AuditService,
    @Inject(NotificationsService) private readonly notificationsService: NotificationsService,
  ) {}

  async listProviders(location?: string) {
    const data = await this.prisma.organisation.findMany({
      where: {
        type: OrganisationType.TECHNICAL_SERVICE_PROVIDER,
        ...(location ? { location: { contains: location, mode: 'insensitive' } } : {}),
      },
      orderBy: [{ verificationStatus: 'desc' }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        slug: true,
        location: true,
        description: true,
        verificationStatus: true,
        isDemo: true,
      },
    });
    return { data };
  }

  async listRequests(
    viewer?: AuthenticatedUser,
    filters?: { categoryId?: string; status?: ServiceRequestStatus; mine?: boolean },
  ) {
    const where: Prisma.TechnicalServiceRequestWhereInput = {
      ...(filters?.categoryId ? { categoryId: filters.categoryId } : {}),
      ...(filters?.status ? { status: filters.status } : {}),
    };

    if (filters?.mine && viewer) {
      where.OR = [
        { organisationId: { in: viewer.organisationIds } },
        {
          assignments: {
            some: { providerOrgId: { in: viewer.organisationIds } },
          },
        },
      ];
    } else if (!viewer || viewer.role !== 'ADMIN') {
      // Public or general listing excludes CONFIDENTIAL_PARTIES unless participant
      if (!viewer) {
        where.sensitivityLevel = { not: SensitivityLevel.CONFIDENTIAL_PARTIES };
      } else {
        where.OR = [
          { sensitivityLevel: { not: SensitivityLevel.CONFIDENTIAL_PARTIES } },
          { organisationId: { in: viewer.organisationIds } },
          { assignments: { some: { providerOrgId: { in: viewer.organisationIds } } } },
        ];
      }
    }

    const rows = await this.prisma.technicalServiceRequest.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }],
      include: {
        category: true,
        organisation: { select: { id: true, name: true, location: true, verificationStatus: true } },
        assignments: {
          select: {
            id: true,
            providerOrgId: true,
            status: true,
            providerOrg: { select: { id: true, name: true } },
          },
        },
        resolution: true,
      },
    });

    // Redact restrictedDetails unless requester org, selected provider org, or admin
    const data = rows.map((row) => {
      const isRequester = Boolean(viewer && viewer.organisationIds.includes(row.organisationId));
      const isSelectedProvider = Boolean(
        viewer &&
          row.assignments.some(
            (a) =>
              viewer.organisationIds.includes(a.providerOrgId) &&
              (a.status === ServiceAssignmentStatus.SELECTED ||
                a.status === ServiceAssignmentStatus.COMPLETED),
          ),
      );
      const isAdmin = viewer?.role === 'ADMIN';
      return {
        ...row,
        restrictedDetails:
          isRequester || isSelectedProvider || isAdmin ? row.restrictedDetails : null,
      };
    });

    return { data };
  }

  async getRequestDetail(id: string, viewer?: AuthenticatedUser) {
    const req = await this.prisma.technicalServiceRequest.findUnique({
      where: { id },
      include: {
        category: true,
        organisation: { select: { id: true, name: true, location: true, verificationStatus: true } },
        assignments: {
          include: {
            providerOrg: { select: { id: true, name: true, location: true, verificationStatus: true } },
            responder: { select: { id: true, fullName: true } },
          },
        },
        updates: {
          orderBy: { createdAt: 'asc' },
          include: { author: { select: { id: true, fullName: true } } },
        },
        resolution: {
          include: {
            approvedBy: { select: { id: true, fullName: true } },
            knowledgeRecord: true,
          },
        },
      },
    });

    if (!req) throw new NotFoundException('Technical service request not found');

    const isRequester = Boolean(viewer && viewer.organisationIds.includes(req.organisationId));
    const isAnyProviderOrg = Boolean(
      viewer && req.assignments.some((a) => viewer.organisationIds.includes(a.providerOrgId)),
    );
    const isSelectedProvider = Boolean(
      viewer &&
        req.assignments.some(
          (a) =>
            viewer.organisationIds.includes(a.providerOrgId) &&
            (a.status === ServiceAssignmentStatus.SELECTED ||
              a.status === ServiceAssignmentStatus.COMPLETED),
        ),
    );
    const isAdmin = viewer?.role === 'ADMIN';

    if (
      req.sensitivityLevel === SensitivityLevel.CONFIDENTIAL_PARTIES &&
      !isRequester &&
      !isAnyProviderOrg &&
      !isAdmin
    ) {
      throw new ForbiddenException('Access to confidential technical request is restricted');
    }

    const canSeeRestricted = isRequester || isSelectedProvider || isAdmin;
    return {
      ...req,
      restrictedDetails: canSeeRestricted ? req.restrictedDetails : null,
      assignments:
        isRequester || isAdmin
          ? req.assignments
          : req.assignments.filter(
              (a) =>
                (viewer && viewer.organisationIds.includes(a.providerOrgId)) ||
                a.status === ServiceAssignmentStatus.SELECTED ||
                a.status === ServiceAssignmentStatus.COMPLETED,
            ),
    };
  }

  async createRequest(user: AuthenticatedUser, input: CreateTechnicalServiceRequestInput) {
    const orgId = user.organisationIds[0];
    if (!orgId) {
      throw new ForbiddenException(
        'You must belong to an organisation to create a technical service request',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const created = await tx.technicalServiceRequest.create({
        data: {
          organisationId: orgId,
          createdById: user.id,
          categoryId: input.categoryId,
          title: input.title,
          description: input.description,
          restrictedDetails: input.restrictedDetails ?? null,
          equipmentType: input.equipmentType,
          urgency: input.urgency,
          location: input.location,
          requiredExpertise: input.requiredExpertise,
          sensitivityLevel: input.sensitivityLevel,
          status: ServiceRequestStatus.OPEN,
        },
        include: { category: true, organisation: { select: { id: true, name: true } } },
      });

      await this.auditService.log(
        {
          actorId: user.id,
          action: 'TECHNICAL_SERVICE_REQUEST_CREATED',
          entityType: 'TechnicalServiceRequest',
          entityId: created.id,
          metadata: { urgency: input.urgency, sensitivityLevel: input.sensitivityLevel },
        },
        tx,
      );

      return created;
    });
  }

  async respondAsProvider(
    requestId: string,
    user: AuthenticatedUser,
    input: { proposalSummary: string; estimatedTimeline: string },
  ) {
    const providerOrgId = user.organisationIds[0];
    if (!providerOrgId) {
      throw new ForbiddenException('Service provider organisation membership required');
    }

    const req = await this.prisma.technicalServiceRequest.findUnique({ where: { id: requestId } });
    if (!req) throw new NotFoundException('Technical service request not found');
    if (
      req.status !== ServiceRequestStatus.OPEN &&
      req.status !== ServiceRequestStatus.MATCHING
    ) {
      throw new BadRequestException('This technical service request is no longer accepting responses');
    }

    const existing = await this.prisma.technicalServiceAssignment.findUnique({
      where: { requestId_providerOrgId: { requestId, providerOrgId } },
    });
    if (existing) {
      throw new ConflictException('Your organisation has already responded to this request');
    }

    return this.prisma.$transaction(async (tx) => {
      const assignment = await tx.technicalServiceAssignment.create({
        data: {
          requestId,
          providerOrgId,
          responderId: user.id,
          proposalSummary: input.proposalSummary,
          estimatedTimeline: input.estimatedTimeline,
          status: ServiceAssignmentStatus.PROPOSED,
        },
      });

      if (req.status === ServiceRequestStatus.OPEN) {
        await tx.technicalServiceRequest.update({
          where: { id: requestId },
          data: { status: ServiceRequestStatus.MATCHING },
        });
      }

      await this.notificationsService.notify(
        {
          userId: req.createdById,
          type: NotificationType.TECHNICAL_SERVICE_UPDATE,
          title: 'Service Provider Response Received',
          body: `A technical service provider submitted a response for "${req.title}".`,
          linkUrl: `/technical-services/${requestId}`,
        },
        tx,
      );

      return assignment;
    });
  }

  async assignProvider(requestId: string, user: AuthenticatedUser, assignmentId: string) {
    const req = await this.prisma.technicalServiceRequest.findUnique({ where: { id: requestId } });
    if (!req) throw new NotFoundException('Technical service request not found');
    if (!user.organisationIds.includes(req.organisationId)) {
      throw new ForbiddenException('Only the requesting organisation can assign a provider');
    }

    if (
      !canTransitionServiceRequest(
        req.status as unknown as SharedReqStatus,
        SharedReqStatus.ASSIGNED,
      )
    ) {
      throw new BadRequestException(`Cannot assign provider in status ${req.status}`);
    }

    const assignment = await this.prisma.technicalServiceAssignment.findFirst({
      where: { id: assignmentId, requestId },
    });
    if (!assignment) throw new NotFoundException('Provider response not found');

    return this.prisma.$transaction(async (tx) => {
      await tx.technicalServiceAssignment.updateMany({
        where: { requestId, id: { not: assignmentId } },
        data: { status: ServiceAssignmentStatus.DECLINED },
      });

      const selected = await tx.technicalServiceAssignment.update({
        where: { id: assignmentId },
        data: { status: ServiceAssignmentStatus.SELECTED, assignedAt: new Date() },
      });

      await tx.technicalServiceRequest.update({
        where: { id: requestId },
        data: { status: ServiceRequestStatus.ASSIGNED },
      });

      await this.notificationsService.notify(
        {
          userId: selected.responderId,
          type: NotificationType.TECHNICAL_SERVICE_UPDATE,
          title: 'Technical Service Assignment Confirmed',
          body: `Your team was assigned to "${req.title}".`,
          linkUrl: `/technical-services/${requestId}`,
        },
        tx,
      );

      await this.auditService.log(
        {
          actorId: user.id,
          action: 'TECHNICAL_SERVICE_ASSIGNED',
          entityType: 'TechnicalServiceRequest',
          entityId: requestId,
          metadata: { assignmentId, providerOrgId: selected.providerOrgId },
        },
        tx,
      );

      return selected;
    });
  }

  async addUpdate(
    requestId: string,
    user: AuthenticatedUser,
    input: { summary: string; readyForSignOff?: boolean },
  ) {
    const req = await this.prisma.technicalServiceRequest.findUnique({
      where: { id: requestId },
      include: {
        assignments: { where: { status: ServiceAssignmentStatus.SELECTED } },
      },
    });
    if (!req) throw new NotFoundException('Technical service request not found');

    const selected = req.assignments[0];
    const isRequester = user.organisationIds.includes(req.organisationId);
    const isSelectedProvider = Boolean(
      selected && user.organisationIds.includes(selected.providerOrgId),
    );
    if (!isRequester && !isSelectedProvider) {
      throw new ForbiddenException('Only assigned service parties may log updates');
    }

    if (
      req.status !== ServiceRequestStatus.ASSIGNED &&
      req.status !== ServiceRequestStatus.IN_PROGRESS &&
      req.status !== ServiceRequestStatus.PENDING_SIGN_OFF
    ) {
      throw new BadRequestException(`Updates cannot be logged in status ${req.status}`);
    }

    const nextStatus = input.readyForSignOff
      ? ServiceRequestStatus.PENDING_SIGN_OFF
      : ServiceRequestStatus.IN_PROGRESS;

    return this.prisma.$transaction(async (tx) => {
      const update = await tx.technicalServiceUpdate.create({
        data: {
          requestId,
          assignmentId: selected?.id ?? null,
          authorId: user.id,
          summary: input.summary,
          isApprovedUpdate: isRequester,
        },
      });

      await tx.technicalServiceRequest.update({
        where: { id: requestId },
        data: { status: nextStatus },
      });

      const notifyUserId = isSelectedProvider ? req.createdById : selected?.responderId;
      if (notifyUserId) {
        await this.notificationsService.notify(
          {
            userId: notifyUserId,
            type: NotificationType.TECHNICAL_SERVICE_UPDATE,
            title: input.readyForSignOff
              ? 'Technical Service Ready for Sign-off'
              : 'Technical Service Update Logged',
            body: `Update on "${req.title}": ${input.summary.slice(0, 120)}`,
            linkUrl: `/technical-services/${requestId}`,
          },
          tx,
        );
      }

      return update;
    });
  }

  async resolveAndConfirm(
    requestId: string,
    user: AuthenticatedUser,
    input: {
      outcomeSummary: string;
      safetySignoffConfirmed: boolean;
      createKnowledgeRecord?: boolean;
      knowledgeTitle?: string;
      problemSummary?: string;
    },
  ) {
    if (!input.safetySignoffConfirmed) {
      throw new BadRequestException(
        'Authorised personnel safety sign-off confirmation is mandatory to resolve a technical request',
      );
    }

    const req = await this.prisma.technicalServiceRequest.findUnique({
      where: { id: requestId },
      include: {
        assignments: { where: { status: ServiceAssignmentStatus.SELECTED } },
      },
    });
    if (!req) throw new NotFoundException('Technical service request not found');
    if (!user.organisationIds.includes(req.organisationId)) {
      throw new ForbiddenException(
        'Only an authorised representative of the requesting organisation can approve resolution',
      );
    }

    if (
      req.status !== ServiceRequestStatus.IN_PROGRESS &&
      req.status !== ServiceRequestStatus.PENDING_SIGN_OFF &&
      req.status !== ServiceRequestStatus.ASSIGNED
    ) {
      throw new BadRequestException(`Cannot resolve request in status ${req.status}`);
    }

    const selected = req.assignments[0];

    return this.prisma.$transaction(async (tx) => {
      const resolution = await tx.technicalServiceResolution.create({
        data: {
          requestId,
          approvedById: user.id,
          outcomeSummary: input.outcomeSummary,
          safetySignoffConfirmed: true,
        },
      });

      if (selected) {
        await tx.technicalServiceAssignment.update({
          where: { id: selected.id },
          data: { status: ServiceAssignmentStatus.COMPLETED },
        });
      }

      await tx.technicalServiceRequest.update({
        where: { id: requestId },
        data: { status: ServiceRequestStatus.RESOLVED },
      });

      if (input.createKnowledgeRecord) {
        await tx.knowledgeRecord.create({
          data: {
            categoryId: req.categoryId,
            resolutionId: resolution.id,
            sourceOrgId: req.organisationId,
            authorId: selected?.responderId ?? user.id,
            title: input.knowledgeTitle ?? `${req.title} — Continuity Summary`,
            problemSummary: input.problemSummary ?? req.description,
            approvedResolutionSummary: input.outcomeSummary,
            reviewStatus: KnowledgeReviewStatus.REVIEW_PENDING,
            accessScope: KnowledgeAccessScope.REGISTERED_USERS,
          },
        });
      }

      if (selected) {
        await this.notificationsService.notify(
          {
            userId: selected.responderId,
            type: NotificationType.TECHNICAL_SERVICE_UPDATE,
            title: 'Technical Service Outcome Approved',
            body: `Authorised representative confirmed resolution for "${req.title}".`,
            linkUrl: `/technical-services/${requestId}`,
          },
          tx,
        );
      }

      await this.auditService.log(
        {
          actorId: user.id,
          action: 'TECHNICAL_SERVICE_RESOLVED',
          entityType: 'TechnicalServiceResolution',
          entityId: resolution.id,
          metadata: { requestId, safetySignoffConfirmed: true },
        },
        tx,
      );

      return resolution;
    });
  }

  async listKnowledgeRecords(viewer?: AuthenticatedUser) {
    const allowedScopes: KnowledgeAccessScope[] = viewer
      ? [KnowledgeAccessScope.PUBLIC, KnowledgeAccessScope.REGISTERED_USERS]
      : [KnowledgeAccessScope.PUBLIC];

    const data = await this.prisma.knowledgeRecord.findMany({
      where:
        viewer?.role === 'ADMIN'
          ? undefined
          : {
              OR: [
                {
                  reviewStatus: KnowledgeReviewStatus.APPROVED,
                  accessScope: { in: allowedScopes },
                },
                ...(viewer && viewer.organisationIds.length > 0
                  ? [{ sourceOrgId: { in: viewer.organisationIds } }]
                  : []),
              ],
            },
      orderBy: { createdAt: 'desc' },
      include: {
        category: true,
        sourceOrg: { select: { id: true, name: true } },
        author: { select: { id: true, fullName: true } },
        approvedBy: { select: { id: true, fullName: true } },
      },
    });
    return { data };
  }

  async reviewKnowledgeRecord(
    id: string,
    user: AuthenticatedUser,
    input: { approve: boolean; accessScope?: KnowledgeAccessScope },
  ) {
    const record = await this.prisma.knowledgeRecord.findUnique({ where: { id } });
    if (!record) throw new NotFoundException('Knowledge record not found');

    const isAdmin = user.role === 'ADMIN';
    const isSourceOrg = user.organisationIds.includes(record.sourceOrgId);
    if (!isAdmin && !isSourceOrg) {
      throw new ForbiddenException('Only authorised source organisation members or admins may review');
    }

    const updated = await this.prisma.knowledgeRecord.update({
      where: { id },
      data: {
        reviewStatus: input.approve
          ? KnowledgeReviewStatus.APPROVED
          : KnowledgeReviewStatus.REJECTED,
        ...(input.accessScope ? { accessScope: input.accessScope } : {}),
        approvedById: user.id,
        approvedAt: new Date(),
      },
    });

    await this.auditService.log({
      actorId: user.id,
      action: input.approve ? 'KNOWLEDGE_RECORD_APPROVED' : 'KNOWLEDGE_RECORD_REJECTED',
      entityType: 'KnowledgeRecord',
      entityId: id,
    });

    return updated;
  }
}

