import crypto from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  OrganisationMemberRole,
  OrganisationType,
  RegisterInput,
  UserRole,
  UserStatus,
} from '@marinex/shared';
import { AuditService } from '../common/services/audit.service';
import { EmailService } from '../common/services/email.service';
import { PrismaService } from '../prisma/prisma.service';
import { PasswordService } from './password.service';

export interface AuthTokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface AuthUserView {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  status: UserStatus;
  organisations: Array<{
    id: string;
    name: string;
    slug: string;
    type: string;
    memberRole: string;
    verificationStatus: string;
  }>;
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(JwtService) private readonly jwtService: JwtService,
    @Inject(PasswordService) private readonly passwordService: PasswordService,
    @Inject(EmailService) private readonly emailService: EmailService,
    @Inject(AuditService) private readonly auditService: AuditService,
  ) {}

  private hashToken(rawToken: string): string {
    return crypto.createHash('sha256').update(rawToken).digest('hex');
  }

  private getSecrets(): { accessSecret: string; refreshSecret: string } {
    const accessSecret = process.env.JWT_ACCESS_SECRET;
    const refreshSecret = process.env.JWT_REFRESH_SECRET;
    if (!accessSecret || !refreshSecret) {
      throw new Error('JWT secrets must be configured in environment variables');
    }
    return { accessSecret, refreshSecret };
  }

  private slugify(input: string): string {
    return (
      input
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 60) +
      '-' +
      crypto.randomBytes(3).toString('hex')
    );
  }

  async register(
    input: RegisterInput,
    meta?: { userAgent?: string; ipAddress?: string },
  ): Promise<{ user: AuthUserView; tokens: AuthTokenPair }> {
    const existing = await this.prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await this.passwordService.hash(input.password);
    const roleRecord = await this.prisma.role.findUnique({
      where: { code: input.role },
      select: { id: true },
    });

    const userId = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: input.email,
          passwordHash,
          fullName: input.fullName,
          role: input.role,
          roleId: roleRecord?.id ?? null,
          status: UserStatus.ACTIVE,
        },
      });

      if (input.role === UserRole.CANDIDATE) {
        await tx.userProfile.create({
          data: {
            userId: user.id,
            headline: 'Maritime Professional',
            bio: 'Maritime talent profile created on Marinex. Update your skills and qualifications to connect with employers.',
            location: 'Mombasa, Kenya',
            yearsExperience: 0,
            isPublic: true,
            seafarerNoticeAccepted: true,
          },
        });
      } else {
        const orgName =
          input.organisationName?.trim() || `${input.fullName}'s Maritime Organisation`;
        const orgType =
          input.role === UserRole.TRAINING_PROVIDER
            ? OrganisationType.TRAINING_PROVIDER
            : input.role === UserRole.SERVICE_PROVIDER
              ? OrganisationType.TECHNICAL_SERVICE_PROVIDER
              : OrganisationType.MARITIME_EMPLOYER;

        const org = await tx.organisation.create({
          data: {
            name: orgName,
            slug: this.slugify(orgName),
            type: orgType,
            location: 'Mombasa, Kenya',
            description: `${orgName} maritime workspace profile.`,
          },
        });

        await tx.organisationMember.create({
          data: {
            organisationId: org.id,
            userId: user.id,
            memberRole: OrganisationMemberRole.OWNER,
            jobTitle: 'Account Owner',
          },
        });

        if (input.role === UserRole.TRAINING_PROVIDER) {
          await tx.trainingProvider.create({
            data: {
              organisationId: org.id,
              accreditationNotes: 'Pending training provider documentation review.',
              specialties: 'Maritime Skills & Safety',
              isVerified: false,
            },
          });
        }
      }

      await this.auditService.log(
        {
          actorId: user.id,
          action: 'USER_REGISTERED',
          entityType: 'User',
          entityId: user.id,
          metadata: { role: input.role },
          ipAddress: meta?.ipAddress ?? null,
        },
        tx,
      );

      return user.id;
    });

    const tokens = await this.issueSessionTokens(userId, meta);
    const user = await this.getUserView(userId);
    return { user, tokens };
  }

  async login(
    email: string,
    password: string,
    meta?: { userAgent?: string; ipAddress?: string },
  ): Promise<{ user: AuthUserView; tokens: AuthTokenPair }> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (!user || user.deletedAt) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const valid = await this.passwordService.verify(password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (user.status === UserStatus.SUSPENDED) {
      throw new ForbiddenException('Account is suspended. Contact platform administration.');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await this.auditService.log({
      actorId: user.id,
      action: 'USER_LOGIN',
      entityType: 'User',
      entityId: user.id,
      ipAddress: meta?.ipAddress ?? null,
    });

    const tokens = await this.issueSessionTokens(user.id, meta);
    const view = await this.getUserView(user.id);
    return { user: view, tokens };
  }

  async refresh(
    rawRefreshToken: string | undefined,
    meta?: { userAgent?: string; ipAddress?: string },
  ): Promise<{ user: AuthUserView; tokens: AuthTokenPair }> {
    if (!rawRefreshToken) {
      throw new UnauthorizedException('Refresh token is missing');
    }

    const { refreshSecret } = this.getSecrets();
    let payload: { sub: string; sid: string };
    try {
      payload = await this.jwtService.verifyAsync<{ sub: string; sid: string }>(
        rawRefreshToken,
        { secret: refreshSecret },
      );
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const tokenHash = this.hashToken(rawRefreshToken);
    const session = await this.prisma.userSession.findUnique({
      where: { refreshTokenHash: tokenHash },
      include: { user: true },
    });

    if (
      !session ||
      session.revokedAt ||
      session.expiresAt <= new Date() ||
      session.userId !== payload.sub ||
      session.user.deletedAt ||
      session.user.status !== UserStatus.ACTIVE
    ) {
      throw new UnauthorizedException('Refresh session is no longer valid');
    }

    await this.prisma.userSession.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });

    const tokens = await this.issueSessionTokens(session.userId, meta);
    const user = await this.getUserView(session.userId);
    return { user, tokens };
  }

  async logout(rawRefreshToken?: string, userId?: string): Promise<void> {
    if (rawRefreshToken) {
      const tokenHash = this.hashToken(rawRefreshToken);
      await this.prisma.userSession.updateMany({
        where: { refreshTokenHash: tokenHash, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    if (userId) {
      await this.auditService.log({
        actorId: userId,
        action: 'USER_LOGOUT',
        entityType: 'User',
        entityId: userId,
      });
    }
  }

  async forgotPassword(email: string): Promise<{ message: string }> {
    const normalized = email.toLowerCase().trim();
    const user = await this.prisma.user.findUnique({
      where: { email: normalized },
      select: { id: true, email: true, fullName: true, deletedAt: true },
    });

    if (user && !user.deletedAt) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = this.hashToken(rawToken);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

      await this.prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      });

      const webBase = process.env.CORS_ORIGIN?.split(',')[0]?.trim() || 'http://localhost:3000';
      const resetUrl = `${webBase}/reset-password?token=${rawToken}`;
      await this.emailService.sendMail({
        to: user.email,
        subject: 'Marinex Password Reset Request',
        text: `Hello ${user.fullName}, reset your password using this one-time link (valid 1 hour): ${resetUrl}`,
      });
    }

    return {
      message: 'If an account matches that email, a password reset link has been dispatched.',
    };
  }

  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    const tokenHash = this.hashToken(token);
    const record = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!record || record.usedAt || record.expiresAt <= new Date() || record.user.deletedAt) {
      throw new BadRequestException('Password reset token is invalid or has expired');
    }

    const passwordHash = await this.passwordService.hash(newPassword);

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      });
      await tx.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      });
      await tx.userSession.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await this.auditService.log(
        {
          actorId: record.userId,
          action: 'PASSWORD_RESET_COMPLETED',
          entityType: 'User',
          entityId: record.userId,
        },
        tx,
      );
    });

    return { message: 'Password has been reset successfully. Please sign in.' };
  }

  async getUserView(userId: string): Promise<AuthUserView> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        status: true,
        organisationMemberships: {
          select: {
            memberRole: true,
            organisation: {
              select: {
                id: true,
                name: true,
                slug: true,
                type: true,
                verificationStatus: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('User account not found');
    }

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role as UserRole,
      status: user.status as UserStatus,
      organisations: user.organisationMemberships.map((m) => ({
        id: m.organisation.id,
        name: m.organisation.name,
        slug: m.organisation.slug,
        type: m.organisation.type,
        memberRole: m.memberRole,
        verificationStatus: m.organisation.verificationStatus,
      })),
    };
  }

  private async issueSessionTokens(
    userId: string,
    meta?: { userAgent?: string; ipAddress?: string },
  ): Promise<AuthTokenPair> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { id: true, email: true, role: true },
    });

    const { accessSecret, refreshSecret } = this.getSecrets();
    const sessionId = crypto.randomUUID();

    const accessToken = await this.jwtService.signAsync(
      { sub: user.id, email: user.email, role: user.role },
      { secret: accessSecret, expiresIn: '15m' },
    );

    const refreshToken = await this.jwtService.signAsync(
      { sub: user.id, sid: sessionId },
      { secret: refreshSecret, expiresIn: '7d' },
    );

    await this.prisma.userSession.create({
      data: {
        userId: user.id,
        refreshTokenHash: this.hashToken(refreshToken),
        userAgent: meta?.userAgent ?? null,
        ipAddress: meta?.ipAddress ?? null,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    return { accessToken, refreshToken };
  }
}

