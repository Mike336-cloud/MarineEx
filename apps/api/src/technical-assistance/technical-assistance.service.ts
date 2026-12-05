import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { NotificationType, TechnicalAssistanceStatus, UserRole } from '@marinex/database';
import {
  canTransitionTechnicalAssistance,
  CreateTechnicalAssistanceInput,
  TechnicalAssistanceStatus as SharedStatus,
} from '@marinex/shared';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { AuditService } from '../common/services/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TechnicalAssistanceService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditService) private readonly auditService: AuditService,
    @Inject(NotificationsService) private readonly notificationsService: NotificationsService,
  ) {}

  async submitRequest(user: AuthenticatedUser, input: CreateTechnicalAssistanceInput) {
    return this.prisma.$transaction(async (tx) => {
      const created = await tx.technicalAssistanceRequest.create({
        data: {
          machineryId: input.machineryId ?? null,
          requesterId: user.id,
          machineryName: input.machineryName,
          manufacturerName: input.manufacturerName?.trim() || 'Not yet verified',
          modelName: input.modelName?.trim() || 'Not yet verified',
          technicalCategory: input.technicalCategory,
          issueTitle: input.issueTitle,
          description: input.description,
          attachmentUrl: input.attachmentUrl ?? null,
          preferredContact: input.preferredContact,
          status: TechnicalAssistanceStatus.SUBMITTED,
        },
        include: {
          machinery: { select: { id: true, name: true, slug: true } },
        },
      });

      const admins = await tx.user.findMany({
        where: { role: UserRole.ADMIN, status: 'ACTIVE' },
        select: { id: true },
      });

      for (const admin of admins) {
        await this.notificationsService.notify(
          {
            userId: admin.id,
            type: NotificationType.TECHNICAL_SERVICE_UPDATE,
            title: 'New Technical Assistance Request',
            body: `${user.fullName} submitted a technical assistance request for ${input.machineryName}: ${input.issueTitle}`,
            linkUrl: '/admin/knowledge-hub',
          },
          tx,
        );
      }

      await this.auditService.log(
        {
          actorId: user.id,
          action: 'TECHNICAL_ASSISTANCE_SUBMITTED',
          entityType: 'TechnicalAssistanceRequest',
          entityId: created.id,
          metadata: { machineryName: input.machineryName },
        },
        tx,
      );

      return created;
    });
  }

  async listMine(user: AuthenticatedUser) {
    const liaison = await this.prisma.technicalLiaison.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });

    const data = await this.prisma.technicalAssistanceRequest.findMany({
      where: {
        OR: [
          { requesterId: user.id },
          ...(liaison ? [{ liaisonId: liaison.id }] : []),
        ],
      },
      orderBy: { createdAt: 'desc' },
      include: {
        machinery: { select: { id: true, name: true, slug: true } },
        liaison: {
          include: {
            user: { select: { id: true, fullName: true } },
            organisation: { select: { id: true, name: true } },
          },
        },
      },
    });
    return { data };
  }

  async listAllForAdmin() {
    const [requests, liaisons] = await Promise.all([
      this.prisma.technicalAssistanceRequest.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          requester: { select: { id: true, fullName: true, email: true } },
          machinery: { select: { id: true, name: true, slug: true } },
          liaison: {
            include: {
              user: { select: { id: true, fullName: true } },
              organisation: { select: { id: true, name: true } },
            },
          },
        },
      }),
      this.prisma.technicalLiaison.findMany({
        where: { isActive: true },
        include: {
          user: { select: { id: true, fullName: true, email: true } },
          organisation: { select: { id: true, name: true } },
        },
      }),
    ]);
    return { data: requests, liaisons };
  }

  async getDetail(id: string, user: AuthenticatedUser) {
    const req = await this.prisma.technicalAssistanceRequest.findUnique({
      where: { id },
      include: {
        requester: { select: { id: true, fullName: true, email: true } },
        machinery: { select: { id: true, name: true, slug: true } },
        liaison: {
          include: {
            user: { select: { id: true, fullName: true } },
            organisation: { select: { id: true, name: true } },
          },
        },
      },
    });

    if (!req) throw new NotFoundException('Technical assistance request not found');

    const isAdmin = user.role === 'ADMIN';
    const isRequester = req.requesterId === user.id;
    const isAssignedLiaison = req.liaison?.userId === user.id;

    if (!isAdmin && !isRequester && !isAssignedLiaison) {
      throw new ForbiddenException('You do not have access to this private assistance request');
    }

    return req;
  }

  async manageRequest(
    id: string,
    actor: AuthenticatedUser,
    input: {
      status?: TechnicalAssistanceStatus;
      liaisonId?: string | null;
      resolutionNotes?: string | null;
    },
  ) {
    const existing = await this.prisma.technicalAssistanceRequest.findUnique({
      where: { id },
      include: { liaison: true },
    });
    if (!existing) throw new NotFoundException('Technical assistance request not found');

    const isAdmin = actor.role === 'ADMIN';
    const isAssignedLiaison = existing.liaison?.userId === actor.id;
    if (!isAdmin && !isAssignedLiaison) {
      throw new ForbiddenException('Only administrators or assigned liaisons may update this request');
    }

    if (input.liaisonId !== undefined && !isAdmin) {
      throw new ForbiddenException('Only administrators may assign technical liaisons');
    }

    if (
      input.status &&
      input.status !== existing.status &&
      !canTransitionTechnicalAssistance(
        existing.status as unknown as SharedStatus,
        input.status as unknown as SharedStatus,
      )
    ) {
      throw new BadRequestException(
        `Invalid technical assistance status transition from ${existing.status} to ${input.status}`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.technicalAssistanceRequest.update({
        where: { id },
        data: {
          ...(input.status ? { status: input.status } : {}),
          ...(input.liaisonId !== undefined ? { liaisonId: input.liaisonId } : {}),
          ...(input.resolutionNotes !== undefined
            ? { resolutionNotes: input.resolutionNotes }
            : {}),
        },
        include: {
          liaison: { include: { user: { select: { id: true, fullName: true } } } },
        },
      });

      await this.notificationsService.notify(
        {
          userId: existing.requesterId,
          type: NotificationType.TECHNICAL_SERVICE_UPDATE,
          title: `Technical Assistance Update: ${updated.status.replace(/_/g, ' ')}`,
          body: `Your technical assistance request "${existing.issueTitle}" is now ${updated.status.replace(/_/g, ' ')}.`,
          linkUrl: '/knowledge-hub/assistance',
        },
        tx,
      );

      await this.auditService.log(
        {
          actorId: actor.id,
          action: 'TECHNICAL_ASSISTANCE_UPDATED',
          entityType: 'TechnicalAssistanceRequest',
          entityId: id,
          metadata: {
            status: updated.status,
            liaisonId: updated.liaisonId,
          },
        },
        tx,
      );

      return updated;
    });
  }
}

