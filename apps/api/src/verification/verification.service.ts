import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  OrganisationMemberRole,
  VerificationStatus,
  VerificationTargetType,
} from '@marinex/database';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { AuditService } from '../common/services/audit.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class VerificationService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditService) private readonly auditService: AuditService,
  ) {}

  async submitEvidence(
    user: AuthenticatedUser,
    input: {
      targetType: VerificationTargetType;
      targetId: string;
      evidenceSummary: string;
      evidenceUrl?: string | null;
    },
  ) {
    if (input.targetType === VerificationTargetType.ORGANISATION) {
      const membership = await this.prisma.organisationMember.findUnique({
        where: {
          organisationId_userId: { organisationId: input.targetId, userId: user.id },
        },
      });
      if (
        !membership ||
        (membership.memberRole !== OrganisationMemberRole.OWNER &&
          membership.memberRole !== OrganisationMemberRole.MANAGER)
      ) {
        throw new ForbiddenException(
          'Only organisation owners or managers may submit organisation verification',
        );
      }
      await this.prisma.organisation.update({
        where: { id: input.targetId },
        data: { verificationStatus: VerificationStatus.PENDING },
      });
    } else if (input.targetType === VerificationTargetType.QUALIFICATION) {
      const qual = await this.prisma.qualification.findFirst({
        where: { id: input.targetId, profile: { userId: user.id } },
      });
      if (!qual) throw new NotFoundException('Qualification not found for your account');
      await this.prisma.qualification.update({
        where: { id: qual.id },
        data: { verificationStatus: VerificationStatus.PENDING },
      });
    } else if (input.targetType === VerificationTargetType.CERTIFICATE) {
      const cert = await this.prisma.certificate.findFirst({
        where: { id: input.targetId, profile: { userId: user.id } },
      });
      if (!cert) throw new NotFoundException('Certificate not found for your account');
      await this.prisma.certificate.update({
        where: { id: cert.id },
        data: { verificationStatus: VerificationStatus.PENDING },
      });
    } else if (input.targetType === VerificationTargetType.IDENTITY) {
      if (input.targetId !== user.id) {
        throw new ForbiddenException('You can only submit identity verification for yourself');
      }
    }

    const record = await this.prisma.verificationRecord.create({
      data: {
        targetType: input.targetType,
        targetId: input.targetId,
        submittedById: user.id,
        status: VerificationStatus.PENDING,
        evidenceSummary: input.evidenceSummary,
        evidenceUrl: input.evidenceUrl ?? null,
      },
    });

    await this.auditService.log({
      actorId: user.id,
      action: 'VERIFICATION_SUBMITTED',
      entityType: input.targetType,
      entityId: input.targetId,
      metadata: { verificationRecordId: record.id },
    });

    return record;
  }

  async listMine(userId: string) {
    const data = await this.prisma.verificationRecord.findMany({
      where: { submittedById: userId },
      orderBy: { createdAt: 'desc' },
    });
    return { data };
  }
}
