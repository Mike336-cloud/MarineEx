import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  DisputeStatus,
  EngagementStatus,
  ModerationStatus,
  ReportStatus,
  UserRole,
  UserStatus,
  VerificationStatus,
  VerificationTargetType,
} from '@marinex/shared';
import { z } from 'zod';
import { AuthenticatedUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AdminService } from './admin.service';

const UserStatusSchema = z.object({
  status: z.enum([UserStatus.ACTIVE, UserStatus.SUSPENDED]),
  reason: z.string().trim().min(5).max(500),
});

const ReviewVerificationSchema = z.object({
  approve: z.boolean(),
  reviewNotes: z.string().trim().min(5).max(1000),
});

const ModerateOppSchema = z.object({
  moderationStatus: z.nativeEnum(ModerationStatus),
  reason: z.string().trim().min(5).max(1000),
});

const ResolveReportSchema = z.object({
  status: z.enum([ReportStatus.RESOLVED, ReportStatus.DISMISSED, ReportStatus.REVIEWING]),
  resolutionNotes: z.string().trim().min(5).max(1000),
});

const ResolveDisputeSchema = z.object({
  status: z.enum([DisputeStatus.RESOLVED, DisputeStatus.DISMISSED]),
  resolutionNotes: z.string().trim().min(5).max(1000),
  engagementStatus: z
    .enum([EngagementStatus.ACTIVE, EngagementStatus.COMPLETED, EngagementStatus.CANCELLED])
    .optional(),
});

const CreateSkillSchema = z.object({
  name: z.string().trim().min(2).max(100),
  category: z.string().trim().min(2).max(80),
});

const CreateCategorySchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(500),
});

@ApiTags('Admin')
@Roles(UserRole.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(@Inject(AdminService) private readonly adminService: AdminService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Get platform administrative metrics' })
  getOverview() {
    return this.adminService.getOverview();
  }

  @Get('users')
  @ApiOperation({ summary: 'List platform users' })
  listUsers(
    @Query('search') search?: string,
    @Query('role') role?: UserRole,
    @Query('status') status?: UserStatus,
  ) {
    return this.adminService.listUsers({ search, role, status });
  }

  @Patch('users/:id/status')
  @ApiOperation({ summary: 'Suspend or reactivate user account' })
  updateUserStatus(
    @Param('id') id: string,
    @CurrentUser() admin: AuthenticatedUser,
    @Body(new ZodValidationPipe(UserStatusSchema)) body: z.infer<typeof UserStatusSchema>,
  ) {
    return this.adminService.updateUserStatus(admin.id, id, body.status, body.reason);
  }

  @Get('verifications')
  @ApiOperation({ summary: 'List verification submissions for review' })
  listVerifications(
    @Query('targetType') targetType?: VerificationTargetType,
    @Query('status') status?: VerificationStatus,
  ) {
    return this.adminService.listVerifications({ targetType, status });
  }

  @Post('verifications/:id/review')
  @ApiOperation({ summary: 'Approve or reject verification submission' })
  reviewVerification(
    @Param('id') id: string,
    @CurrentUser() admin: AuthenticatedUser,
    @Body(new ZodValidationPipe(ReviewVerificationSchema))
    body: z.infer<typeof ReviewVerificationSchema>,
  ) {
    return this.adminService.reviewVerification(admin.id, id, body.approve, body.reviewNotes);
  }

  @Get('opportunities')
  @ApiOperation({ summary: 'List opportunities for moderation' })
  listOpportunities(@Query('moderationStatus') moderationStatus?: ModerationStatus) {
    return this.adminService.listOpportunities(moderationStatus);
  }

  @Patch('opportunities/:id/moderate')
  @ApiOperation({ summary: 'Moderate an opportunity' })
  moderateOpportunity(
    @Param('id') id: string,
    @CurrentUser() admin: AuthenticatedUser,
    @Body(new ZodValidationPipe(ModerateOppSchema)) body: z.infer<typeof ModerateOppSchema>,
  ) {
    return this.adminService.moderateOpportunity(
      admin.id,
      id,
      body.moderationStatus,
      body.reason,
    );
  }

  @Get('reports-disputes')
  @ApiOperation({ summary: 'List user reports and engagement disputes' })
  listReportsAndDisputes() {
    return this.adminService.listReportsAndDisputes();
  }

  @Patch('reports/:id')
  @ApiOperation({ summary: 'Resolve or dismiss a report' })
  resolveReport(
    @Param('id') id: string,
    @CurrentUser() admin: AuthenticatedUser,
    @Body(new ZodValidationPipe(ResolveReportSchema)) body: z.infer<typeof ResolveReportSchema>,
  ) {
    return this.adminService.resolveReport(admin.id, id, body.status, body.resolutionNotes);
  }

  @Patch('disputes/:id')
  @ApiOperation({ summary: 'Resolve or dismiss an engagement dispute' })
  resolveDispute(
    @Param('id') id: string,
    @CurrentUser() admin: AuthenticatedUser,
    @Body(new ZodValidationPipe(ResolveDisputeSchema))
    body: z.infer<typeof ResolveDisputeSchema>,
  ) {
    return this.adminService.resolveDispute(admin.id, id, body);
  }

  @Post('skills')
  @ApiOperation({ summary: 'Create a platform skill' })
  createSkill(
    @CurrentUser() admin: AuthenticatedUser,
    @Body(new ZodValidationPipe(CreateSkillSchema)) body: z.infer<typeof CreateSkillSchema>,
  ) {
    return this.adminService.createSkill(admin.id, body);
  }

  @Post('categories')
  @ApiOperation({ summary: 'Create a technical service category' })
  createCategory(
    @CurrentUser() admin: AuthenticatedUser,
    @Body(new ZodValidationPipe(CreateCategorySchema))
    body: z.infer<typeof CreateCategorySchema>,
  ) {
    return this.adminService.createCategory(admin.id, body);
  }

  @Get('audit-logs')
  @ApiOperation({ summary: 'Inspect immutable platform audit logs' })
  listAuditLogs(@Query('page') page?: string, @Query('limit') limit?: string) {
    return this.adminService.listAuditLogs(
      page ? Number(page) : 1,
      limit ? Number(limit) : 30,
    );
  }
}

