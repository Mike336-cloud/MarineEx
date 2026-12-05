import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DisputeStatus,
  EngagementStatus,
  ModerationStatus,
  NotificationType,
  Prisma,
  ReportStatus,
  UserRole,
  UserStatus,
  VerificationStatus,
  VerificationTargetType,
} from '@marinex/database';
import { AuditService } from '../common/services/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdminService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditService) private readonly auditService: AuditService,
    @Inject(NotificationsService) private readonly notificationsService: NotificationsService,
  ) {}

  async getOverview() {
    const [
      totalUsers,
      totalOrgs,
      pendingVerifications,
      publishedOpportunities,
      activeEngagements,
      openDisputes,
      openReports,
      pendingKnowledge,
    ] = await Promise.all([
      this.prisma.user.count({ where: { deletedAt: null } }),
      this.prisma.organisation.count(),
      this.prisma.verificationRecord.count({ where: { status: VerificationStatus.PENDING } }),
      this.prisma.opportunity.count({ where: { status: 'PUBLISHED' } }),
      this.prisma.engagement.count({ where: { status: EngagementStatus.ACTIVE } }),
      this.prisma.dispute.count({ where: { status: DisputeStatus.OPEN } }),
      this.prisma.report.count({ where: { status: ReportStatus.OPEN } }),
      this.prisma.knowledgeRecord.count({ where: { reviewStatus: 'REVIEW_PENDING' } }),
    ]);

    return {
      totalUsers,
      totalOrgs,
      pendingVerifications,
      publishedOpportunities,
      activeEngagements,
      openDisputes,
      openReports,
      pendingKnowledge,
    };
  }

  async listUsers(params: { search?: string; role?: UserRole; status?: UserStatus }) {
    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      ...(params.role ? { role: params.role } : {}),
      ...(params.status ? { status: params.status } : {}),
      ...(params.search
        ? {
            OR: [
              { fullName: { contains: params.search, mode: 'insensitive' } },
              { email: { contains: params.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const data = await this.prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        status: true,
        lastLoginAt: true,
        createdAt: true,
      },
    });
    return { data };
  }

  async updateUserStatus(
    adminId: string,
    targetUserId: string,
    status: UserStatus,
    reason: string,
  ) {
    const target = await this.prisma.user.findUnique({ where: { id: targetUserId } });
    if (!target) throw new NotFoundException('User not found');
    if (target.id === adminId && status === UserStatus.SUSPENDED) {
      throw new BadRequestException('Administrator cannot suspend their own account');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: targetUserId },
        data: { status },
        select: { id: true, email: true, fullName: true, role: true, status: true },
      });

      if (status === UserStatus.SUSPENDED) {
        await tx.userSession.updateMany({
          where: { userId: targetUserId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      await tx.adminAction.create({
        data: {
          adminId,
          actionType: `USER_STATUS_${status}`,
          targetType: 'User',
          targetId: targetUserId,
          reason,
        },
      });

      await this.auditService.log(
        {
          actorId: adminId,
          action: `ADMIN_USER_${status}`,
          entityType: 'User',
          entityId: targetUserId,
          metadata: { reason },
        },
        tx,
      );

      return updated;
    });
  }

  async listVerifications(params: {
    targetType?: VerificationTargetType;
    status?: VerificationStatus;
  }) {
    const data = await this.prisma.verificationRecord.findMany({
      where: {
        ...(params.targetType ? { targetType: params.targetType } : {}),
        ...(params.status ? { status: params.status } : {}),
      },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      include: {
        submittedBy: { select: { id: true, fullName: true, email: true, role: true } },
        reviewer: { select: { id: true, fullName: true } },
      },
    });
    return { data };
  }

  async reviewVerification(
    adminId: string,
    recordId: string,
    approve: boolean,
    reviewNotes: string,
  ) {
    const record = await this.prisma.verificationRecord.findUnique({ where: { id: recordId } });
    if (!record) throw new NotFoundException('Verification record not found');

    const nextStatus = approve ? VerificationStatus.VERIFIED : VerificationStatus.REJECTED;

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.verificationRecord.update({
        where: { id: recordId },
        data: {
          status: nextStatus,
          reviewerId: adminId,
          reviewNotes,
          reviewedAt: new Date(),
        },
      });

      if (record.targetType === VerificationTargetType.ORGANISATION) {
        await tx.organisation.updateMany({
          where: { id: record.targetId },
          data: { verificationStatus: nextStatus },
        });
        await tx.trainingProvider.updateMany({
          where: { organisationId: record.targetId },
          data: { isVerified: approve },
        });
      } else if (record.targetType === VerificationTargetType.QUALIFICATION) {
        await tx.qualification.updateMany({
          where: { id: record.targetId },
          data: { verificationStatus: nextStatus },
        });
        if (approve) {
          const qual = await tx.qualification.findUnique({ where: { id: record.targetId } });
          if (qual) {
            await tx.userProfile.update({
              where: { id: qual.profileId },
              data: { verificationStatus: VerificationStatus.VERIFIED },
            });
          }
        }
      } else if (record.targetType === VerificationTargetType.CERTIFICATE) {
        await tx.certificate.updateMany({
          where: { id: record.targetId },
          data: { verificationStatus: nextStatus },
        });
      } else if (record.targetType === VerificationTargetType.IDENTITY) {
        await tx.userProfile.updateMany({
          where: { userId: record.targetId },
          data: { verificationStatus: nextStatus },
        });
      }

      await tx.adminAction.create({
        data: {
          adminId,
          actionType: `VERIFICATION_${nextStatus}`,
          targetType: record.targetType,
          targetId: record.targetId,
          reason: reviewNotes,
        },
      });

      await this.notificationsService.notify(
        {
          userId: record.submittedById,
          type: NotificationType.VERIFICATION_UPDATE,
          title: `Verification ${nextStatus}`,
          body: `Your ${record.targetType.toLowerCase()} verification submission was ${nextStatus.toLowerCase()}: ${reviewNotes}`,
          linkUrl:
            record.targetType === VerificationTargetType.ORGANISATION
              ? '/employer/organisation'
              : '/candidate/skills',
        },
        tx,
      );

      await this.auditService.log(
        {
          actorId: adminId,
          action: `VERIFICATION_${nextStatus}`,
          entityType: record.targetType,
          entityId: record.targetId,
          metadata: { recordId, reviewNotes },
        },
        tx,
      );

      return updated;
    });
  }

  async listOpportunities(moderationStatus?: ModerationStatus) {
    const data = await this.prisma.opportunity.findMany({
      where: moderationStatus ? { moderationStatus } : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        organisation: { select: { id: true, name: true } },
        createdBy: { select: { id: true, fullName: true } },
      },
    });
    return { data };
  }

  async moderateOpportunity(
    adminId: string,
    opportunityId: string,
    moderationStatus: ModerationStatus,
    reason: string,
  ) {
    const opp = await this.prisma.opportunity.findUnique({ where: { id: opportunityId } });
    if (!opp) throw new NotFoundException('Opportunity not found');

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.opportunity.update({
        where: { id: opportunityId },
        data: {
          moderationStatus,
          moderationNotes: reason,
        },
      });

      await tx.adminAction.create({
        data: {
          adminId,
          actionType: `OPPORTUNITY_MODERATION_${moderationStatus}`,
          targetType: 'Opportunity',
          targetId: opportunityId,
          reason,
        },
      });

      await this.notificationsService.notify(
        {
          userId: opp.createdById,
          type: NotificationType.ADMIN_NOTICE,
          title: `Opportunity Moderation: ${moderationStatus}`,
          body: `Your opportunity "${opp.title}" moderation status is ${moderationStatus}: ${reason}`,
          linkUrl: '/employer/opportunities',
        },
        tx,
      );

      await this.auditService.log(
        {
          actorId: adminId,
          action: `OPPORTUNITY_MODERATION_${moderationStatus}`,
          entityType: 'Opportunity',
          entityId: opportunityId,
          metadata: { reason },
        },
        tx,
      );

      return updated;
    });
  }

  async listReportsAndDisputes() {
    const [reports, disputes] = await Promise.all([
      this.prisma.report.findMany({
        orderBy: { createdAt: 'desc' },
        include: { reporter: { select: { id: true, fullName: true, email: true } } },
      }),
      this.prisma.dispute.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          raisedBy: { select: { id: true, fullName: true, email: true } },
          engagement: { select: { id: true, title: true, status: true } },
        },
      }),
    ]);
    return { reports, disputes };
  }

  async fileReport(
    reporterId: string,
    input: { targetType: string; targetId: string; reason: string; details: string },
  ) {
    return this.prisma.report.create({
      data: {
        reporterId,
        targetType: input.targetType,
        targetId: input.targetId,
        reason: input.reason,
        details: input.details,
      },
    });
  }

  async resolveReport(
    adminId: string,
    reportId: string,
    status: ReportStatus,
    resolutionNotes: string,
  ) {
    const report = await this.prisma.report.findUnique({ where: { id: reportId } });
    if (!report) throw new NotFoundException('Report not found');

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.report.update({
        where: { id: reportId },
        data: { status, resolutionNotes, resolvedById: adminId },
      });

      await this.auditService.log(
        {
          actorId: adminId,
          action: `REPORT_${status}`,
          entityType: 'Report',
          entityId: reportId,
          metadata: { resolutionNotes },
        },
        tx,
      );

      return updated;
    });
  }

  async resolveDispute(
    adminId: string,
    disputeId: string,
    input: {
      status: DisputeStatus;
      resolutionNotes: string;
      engagementStatus?: EngagementStatus;
    },
  ) {
    const dispute = await this.prisma.dispute.findUnique({ where: { id: disputeId } });
    if (!dispute) throw new NotFoundException('Dispute not found');

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.dispute.update({
        where: { id: disputeId },
        data: {
          status: input.status,
          resolutionNotes: input.resolutionNotes,
          resolvedById: adminId,
          resolvedAt: new Date(),
        },
      });

      if (input.engagementStatus) {
        await tx.engagement.update({
          where: { id: dispute.engagementId },
          data: { status: input.engagementStatus },
        });
      }

      await this.auditService.log(
        {
          actorId: adminId,
          action: `DISPUTE_${input.status}`,
          entityType: 'Dispute',
          entityId: disputeId,
          metadata: {
            resolutionNotes: input.resolutionNotes,
            engagementStatus: input.engagementStatus,
          },
        },
        tx,
      );

      return updated;
    });
  }

  async createSkill(adminId: string, input: { name: string; category: string }) {
    const slug = input.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const skill = await this.prisma.skill.create({
      data: { name: input.name, slug, category: input.category },
    });
    await this.auditService.log({
      actorId: adminId,
      action: 'SKILL_CREATED',
      entityType: 'Skill',
      entityId: skill.id,
    });
    return skill;
  }

  async createCategory(adminId: string, input: { name: string; description: string }) {
    const slug = input.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const cat = await this.prisma.technicalServiceCategory.create({
      data: { name: input.name, slug, description: input.description },
    });
    await this.auditService.log({
      actorId: adminId,
      action: 'SERVICE_CATEGORY_CREATED',
      entityType: 'TechnicalServiceCategory',
      entityId: cat.id,
    });
    return cat;
  }

  async listAuditLogs(page = 1, limit = 30) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
        include: {
          actor: { select: { id: true, fullName: true, email: true, role: true } },
        },
      }),
      this.prisma.auditLog.count(),
    ]);
    return {
      data,
      meta: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.max(1, Math.ceil(total / safeLimit)),
      },
    };
  }
}

