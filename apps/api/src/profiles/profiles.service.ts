import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AvailabilityStatus,
  Prisma,
  ProficiencyLevel,
  UserRole,
  VerificationStatus,
  WorkMode,
} from '@marinex/database';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProfilesService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async listPublicProfiles(params: {
    search?: string;
    skill?: string;
    location?: string;
    availability?: AvailabilityStatus;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.min(50, Math.max(1, params.limit ?? 12));

    const where: Prisma.UserProfileWhereInput = {
      isPublic: true,
      user: {
        role: UserRole.CANDIDATE,
        status: 'ACTIVE',
        deletedAt: null,
      },
      ...(params.location
        ? { location: { contains: params.location, mode: 'insensitive' } }
        : {}),
      ...(params.availability
        ? { availability: { is: { status: params.availability } } }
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
              { headline: { contains: params.search, mode: 'insensitive' } },
              { bio: { contains: params.search, mode: 'insensitive' } },
              { user: { fullName: { contains: params.search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [profiles, total] = await Promise.all([
      this.prisma.userProfile.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ verificationStatus: 'desc' }, { updatedAt: 'desc' }],
        select: {
          id: true,
          userId: true,
          headline: true,
          bio: true,
          location: true,
          yearsExperience: true,
          cadetsLevel: true,
          verificationStatus: true,
          user: {
            select: {
              id: true,
              fullName: true,
            },
          },
          availability: {
            select: {
              status: true,
              preferredWorkMode: true,
              hoursPerWeek: true,
            },
          },
          skills: {
            include: {
              skill: { select: { id: true, name: true, slug: true, category: true } },
            },
          },
          qualifications: {
            select: {
              id: true,
              title: true,
              institution: true,
              level: true,
              obtainedYear: true,
              verificationStatus: true,
            },
          },
        },
      }),
      this.prisma.userProfile.count({ where }),
    ]);

    return {
      data: profiles,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async getMyProfile(userId: string) {
    let profile = await this.prisma.userProfile.findUnique({
      where: { userId },
      include: {
        user: { select: { id: true, email: true, fullName: true, role: true, status: true } },
        skills: { include: { skill: true } },
        qualifications: { orderBy: { obtainedYear: 'desc' } },
        certificates: { orderBy: { issuedAt: 'desc' } },
        experienceRecords: { orderBy: { startDate: 'desc' } },
        portfolioItems: { orderBy: { createdAt: 'desc' } },
        availability: true,
      },
    });

    if (!profile) {
      profile = await this.prisma.userProfile.create({
        data: {
          userId,
          headline: 'Maritime Candidate',
          bio: 'Complete your maritime profile with skills, qualifications, and practical experience.',
          location: 'Mombasa, Kenya',
        },
        include: {
          user: { select: { id: true, email: true, fullName: true, role: true, status: true } },
          skills: { include: { skill: true } },
          qualifications: true,
          certificates: true,
          experienceRecords: true,
          portfolioItems: true,
          availability: true,
        },
      });
    }

    return profile;
  }

  async getProfileByUserId(targetUserId: string, viewer?: AuthenticatedUser) {
    const profile = await this.prisma.userProfile.findUnique({
      where: { userId: targetUserId },
      include: {
        user: { select: { id: true, fullName: true, email: true, role: true, status: true } },
        skills: { include: { skill: true } },
        qualifications: { orderBy: { obtainedYear: 'desc' } },
        certificates: { orderBy: { issuedAt: 'desc' } },
        experienceRecords: { orderBy: { startDate: 'desc' } },
        portfolioItems: { orderBy: { createdAt: 'desc' } },
        availability: true,
      },
    });

    if (!profile) {
      throw new NotFoundException('Candidate profile not found');
    }

    const isSelf = viewer?.id === targetUserId;
    const isAdmin = viewer?.role === 'ADMIN';

    let hasEmployerRelationship = false;
    if (viewer && viewer.organisationIds.length > 0) {
      const relCount = await this.prisma.application.count({
        where: {
          candidateId: targetUserId,
          opportunity: { organisationId: { in: viewer.organisationIds } },
        },
      });
      hasEmployerRelationship = relCount > 0;
    }

    if (!profile.isPublic && !isSelf && !isAdmin && !hasEmployerRelationship) {
      throw new ForbiddenException('This profile is private');
    }

    const canViewPrivateContact = isSelf || isAdmin || hasEmployerRelationship;
    return {
      ...profile,
      phone: canViewPrivateContact ? profile.phone : null,
      user: {
        id: profile.user.id,
        fullName: profile.user.fullName,
        role: profile.user.role,
        email: canViewPrivateContact ? profile.user.email : undefined,
      },
    };
  }

  async updateMyProfile(
    userId: string,
    input: {
      headline: string;
      bio: string;
      location: string;
      phone?: string | null;
      yearsExperience: number;
      cadetsLevel?: string | null;
      isPublic: boolean;
      seafarerNoticeAccepted: boolean;
      availabilityStatus?: AvailabilityStatus;
      preferredWorkMode?: WorkMode;
      hoursPerWeek?: number | null;
    },
  ) {
    const existing = await this.getMyProfile(userId);

    await this.prisma.$transaction(async (tx) => {
      await tx.userProfile.update({
        where: { id: existing.id },
        data: {
          headline: input.headline,
          bio: input.bio,
          location: input.location,
          phone: input.phone ?? null,
          yearsExperience: input.yearsExperience,
          cadetsLevel: input.cadetsLevel ?? null,
          isPublic: input.isPublic,
          seafarerNoticeAccepted: input.seafarerNoticeAccepted,
        },
      });

      if (input.availabilityStatus || input.preferredWorkMode || input.hoursPerWeek !== undefined) {
        await tx.availability.upsert({
          where: { profileId: existing.id },
          update: {
            ...(input.availabilityStatus ? { status: input.availabilityStatus } : {}),
            ...(input.preferredWorkMode ? { preferredWorkMode: input.preferredWorkMode } : {}),
            ...(input.hoursPerWeek !== undefined ? { hoursPerWeek: input.hoursPerWeek } : {}),
          },
          create: {
            profileId: existing.id,
            status: input.availabilityStatus ?? AvailabilityStatus.AVAILABLE,
            preferredWorkMode: input.preferredWorkMode ?? WorkMode.ONSITE,
            hoursPerWeek: input.hoursPerWeek ?? 40,
          },
        });
      }
    });

    return this.getMyProfile(userId);
  }

  async addSkill(
    userId: string,
    input: { skillId: string; proficiency: ProficiencyLevel; yearsUsed: number },
  ) {
    const profile = await this.getMyProfile(userId);
    return this.prisma.userSkill.upsert({
      where: { profileId_skillId: { profileId: profile.id, skillId: input.skillId } },
      update: { proficiency: input.proficiency, yearsUsed: input.yearsUsed },
      create: {
        profileId: profile.id,
        skillId: input.skillId,
        proficiency: input.proficiency,
        yearsUsed: input.yearsUsed,
      },
      include: { skill: true },
    });
  }

  async removeSkill(userId: string, skillId: string) {
    const profile = await this.getMyProfile(userId);
    await this.prisma.userSkill.deleteMany({
      where: { profileId: profile.id, skillId },
    });
    return { deleted: true };
  }

  async addQualification(
    userId: string,
    input: {
      title: string;
      institution: string;
      level: string;
      obtainedYear: number;
      evidenceUrl?: string | null;
    },
  ) {
    const profile = await this.getMyProfile(userId);
    return this.prisma.qualification.create({
      data: {
        profileId: profile.id,
        title: input.title,
        institution: input.institution,
        level: input.level,
        obtainedYear: input.obtainedYear,
        evidenceUrl: input.evidenceUrl ?? null,
        verificationStatus: VerificationStatus.PENDING,
      },
    });
  }

  async removeQualification(userId: string, id: string) {
    const profile = await this.getMyProfile(userId);
    const record = await this.prisma.qualification.findFirst({
      where: { id, profileId: profile.id },
    });
    if (!record) throw new NotFoundException('Qualification not found');
    await this.prisma.qualification.delete({ where: { id } });
    return { deleted: true };
  }

  async addCertificate(
    userId: string,
    input: {
      name: string;
      issuingBody: string;
      certificateNumber?: string | null;
      issuedAt: string;
      expiresAt?: string | null;
      evidenceUrl?: string | null;
    },
  ) {
    const profile = await this.getMyProfile(userId);
    return this.prisma.certificate.create({
      data: {
        profileId: profile.id,
        name: input.name,
        issuingBody: input.issuingBody,
        certificateNumber: input.certificateNumber ?? null,
        issuedAt: new Date(input.issuedAt),
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
        evidenceUrl: input.evidenceUrl ?? null,
        verificationStatus: VerificationStatus.PENDING,
      },
    });
  }

  async removeCertificate(userId: string, id: string) {
    const profile = await this.getMyProfile(userId);
    const record = await this.prisma.certificate.findFirst({
      where: { id, profileId: profile.id },
    });
    if (!record) throw new NotFoundException('Certificate not found');
    await this.prisma.certificate.delete({ where: { id } });
    return { deleted: true };
  }

  async addExperience(
    userId: string,
    input: {
      title: string;
      organisationName: string;
      vesselOrFacilityType?: string | null;
      startDate: string;
      endDate?: string | null;
      isCurrent?: boolean;
      description: string;
    },
  ) {
    const profile = await this.getMyProfile(userId);
    return this.prisma.experienceRecord.create({
      data: {
        profileId: profile.id,
        title: input.title,
        organisationName: input.organisationName,
        vesselOrFacilityType: input.vesselOrFacilityType ?? null,
        startDate: new Date(input.startDate),
        endDate: input.endDate ? new Date(input.endDate) : null,
        isCurrent: Boolean(input.isCurrent),
        description: input.description,
      },
    });
  }

  async removeExperience(userId: string, id: string) {
    const profile = await this.getMyProfile(userId);
    const record = await this.prisma.experienceRecord.findFirst({
      where: { id, profileId: profile.id },
    });
    if (!record) throw new NotFoundException('Experience record not found');
    await this.prisma.experienceRecord.delete({ where: { id } });
    return { deleted: true };
  }

  async addPortfolioItem(
    userId: string,
    input: {
      title: string;
      summary: string;
      projectUrl?: string | null;
      category: string;
      completedAt?: string | null;
    },
  ) {
    const profile = await this.getMyProfile(userId);
    return this.prisma.portfolioItem.create({
      data: {
        profileId: profile.id,
        title: input.title,
        summary: input.summary,
        projectUrl: input.projectUrl ?? null,
        category: input.category,
        completedAt: input.completedAt ? new Date(input.completedAt) : null,
      },
    });
  }

  async removePortfolioItem(userId: string, id: string) {
    const profile = await this.getMyProfile(userId);
    const record = await this.prisma.portfolioItem.findFirst({
      where: { id, profileId: profile.id },
    });
    if (!record) throw new NotFoundException('Portfolio item not found');
    await this.prisma.portfolioItem.delete({ where: { id } });
    return { deleted: true };
  }
}

