import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AdminModule } from './admin/admin.module';
import { ApplicationsModule } from './applications/applications.module';
import { AuthModule } from './auth/auth.module';
import { CommonServicesModule } from './common/common.module';
import { EngagementsModule } from './engagements/engagements.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { HealthModule } from './health/health.module';
import { MachineryModule } from './machinery/machinery.module';
import { MarineAiModule } from './marine-ai/marine-ai.module';
import { NotificationsModule } from './notifications/notifications.module';
import { OpportunitiesModule } from './opportunities/opportunities.module';
import { OrganisationsModule } from './organisations/organisations.module';
import { PrismaModule } from './prisma/prisma.module';
import { ProfilesModule } from './profiles/profiles.module';
import { SkillsModule } from './skills/skills.module';
import { TechnicalAssistanceModule } from './technical-assistance/technical-assistance.module';
import { TechnicalServicesModule } from './technical-services/technical-services.module';
import { TrainingModule } from './training/training.module';
import { UploadsModule } from './uploads/uploads.module';
import { VerificationModule } from './verification/verification.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env'],
    }),
    ThrottlerModule.forRoot([
      {
        ttl: Number(process.env.THROTTLE_TTL_SECONDS ?? 60) * 1000,
        limit: Number(process.env.THROTTLE_LIMIT ?? 100),
      },
    ]),
    PrismaModule,
    CommonServicesModule,
    NotificationsModule,
    AuthModule,
    HealthModule,
    SkillsModule,
    UploadsModule,
    ProfilesModule,
    OrganisationsModule,
    OpportunitiesModule,
    ApplicationsModule,
    EngagementsModule,
    TechnicalServicesModule,
    TrainingModule,
    AdminModule,
    MachineryModule,
    TechnicalAssistanceModule,
    MarineAiModule,
    VerificationModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule {}
