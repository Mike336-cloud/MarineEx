import crypto from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OrganisationMemberRole, OrganisationType } from '@marinex/database';
import { AuditService } from '../common/services/audit.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class OrganisationsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditService) private readonly auditService: AuditService,
  ) {}

  private slugify(name: string): string {
    return (
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 60) +
      '-' +
      crypto.randomBytes(3).toString('hex')
    );
  }

  async listPublic(type?: OrganisationType) {
    const data = await this.prisma.organisation.findMany({
      where: type ? { type } : undefined,
      orderBy: [{ verificationStatus: 'desc' }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        slug: true,
        type: true,
        location: true,
        website: true,
        description: true,
        verificationStatus: true,
        isDemo: true,
      },
    });
    return { data };
  }

  async listMine(userId: string) {
    const memberships = await this.prisma.organisationMember.findMany({
      where: { userId },
      include: {
        organisation: {
          include: {
            members: {
              include: {
                user: { select: { id: true, fullName: true, email: true, role: true } },
              },
            },
          },
        },
      },
    });
    return { data: memberships };
  }

  async getById(id: string) {
    const org = await this.prisma.organisation.findUnique({
      where: { id },
      include: {
        members: {
          include: {
            user: { select: { id: true, fullName: true, role: true } },
          },
        },
      },
    });
    if (!org) throw new NotFoundException('Organisation not found');
    return org;
  }

  async assertMembership(
    organisationId: string,
    userId: string,
    allowedRoles?: OrganisationMemberRole[],
  ) {
    const membership = await this.prisma.organisationMember.findUnique({
      where: { organisationId_userId: { organisationId, userId } },
    });
    if (!membership) {
      throw new ForbiddenException('You are not a member of this organisation');
    }
    if (allowedRoles && !allowedRoles.includes(membership.memberRole)) {
      throw new ForbiddenException('Insufficient organisation member privileges');
    }
    return membership;
  }

  async createOrganisation(
    userId: string,
    input: {
      name: string;
      type: OrganisationType;
      registrationNumber?: string | null;
      location: string;
      website?: string | null;
      description: string;
    },
  ) {
    return this.prisma.$transaction(async (tx) => {
      const org = await tx.organisation.create({
        data: {
          name: input.name,
          slug: this.slugify(input.name),
          type: input.type,
          registrationNumber: input.registrationNumber ?? null,
          location: input.location,
          website: input.website ?? null,
          description: input.description,
        },
      });

      await tx.organisationMember.create({
        data: {
          organisationId: org.id,
          userId,
          memberRole: OrganisationMemberRole.OWNER,
          jobTitle: 'Owner',
        },
      });

      await this.auditService.log(
        {
          actorId: userId,
          action: 'ORGANISATION_CREATED',
          entityType: 'Organisation',
          entityId: org.id,
        },
        tx,
      );

      return org;
    });
  }

  async updateOrganisation(
    organisationId: string,
    userId: string,
    input: {
      name?: string;
      registrationNumber?: string | null;
      location?: string;
      website?: string | null;
      description?: string;
    },
  ) {
    await this.assertMembership(organisationId, userId, [
      OrganisationMemberRole.OWNER,
      OrganisationMemberRole.MANAGER,
    ]);

    return this.prisma.organisation.update({
      where: { id: organisationId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.registrationNumber !== undefined
          ? { registrationNumber: input.registrationNumber }
          : {}),
        ...(input.location !== undefined ? { location: input.location } : {}),
        ...(input.website !== undefined ? { website: input.website } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
      },
    });
  }

  async inviteMember(
    organisationId: string,
    actorId: string,
    input: { email: string; memberRole: OrganisationMemberRole; jobTitle?: string },
  ) {
    await this.assertMembership(organisationId, actorId, [
      OrganisationMemberRole.OWNER,
      OrganisationMemberRole.MANAGER,
    ]);

    const invitee = await this.prisma.user.findUnique({
      where: { email: input.email.toLowerCase().trim() },
      select: { id: true, email: true, fullName: true, deletedAt: true },
    });

    if (!invitee || invitee.deletedAt) {
      throw new NotFoundException('User with that email does not exist on the platform');
    }

    const existing = await this.prisma.organisationMember.findUnique({
      where: { organisationId_userId: { organisationId, userId: invitee.id } },
    });
    if (existing) {
      throw new BadRequestException('User is already a member of this organisation');
    }

    return this.prisma.organisationMember.create({
      data: {
        organisationId,
        userId: invitee.id,
        memberRole: input.memberRole,
        jobTitle: input.jobTitle ?? null,
      },
      include: {
        user: { select: { id: true, fullName: true, email: true, role: true } },
      },
    });
  }

  async removeMember(organisationId: string, actorId: string, memberId: string) {
    await this.assertMembership(organisationId, actorId, [OrganisationMemberRole.OWNER]);
    const member = await this.prisma.organisationMember.findFirst({
      where: { id: memberId, organisationId },
    });
    if (!member) throw new NotFoundException('Organisation member not found');
    if (member.userId === actorId) {
      throw new BadRequestException('Organisation owner cannot remove themselves');
    }
    await this.prisma.organisationMember.delete({ where: { id: memberId } });
    return { deleted: true };
  }
}

