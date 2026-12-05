import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CreateTechnicalServiceRequestInput,
  CreateTechnicalServiceRequestSchema,
  KnowledgeAccessScope,
  ServiceRequestStatus,
  UserRole,
} from '@marinex/shared';
import { z } from 'zod';
import { AuthenticatedUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { TechnicalServicesService } from './technical-services.service';

const ProviderResponseSchema = z.object({
  proposalSummary: z.string().trim().min(10).max(2000),
  estimatedTimeline: z.string().trim().min(2).max(120),
});

const AssignProviderSchema = z.object({
  assignmentId: z.string().min(1),
});

const AddUpdateSchema = z.object({
  summary: z.string().trim().min(10).max(2000),
  readyForSignOff: z.boolean().optional(),
});

const ResolveSchema = z.object({
  outcomeSummary: z.string().trim().min(15).max(3000),
  safetySignoffConfirmed: z.literal(true),
  createKnowledgeRecord: z.boolean().optional(),
  knowledgeTitle: z.string().trim().min(5).max(160).optional(),
  problemSummary: z.string().trim().max(2000).optional(),
});

const ReviewKnowledgeSchema = z.object({
  approve: z.boolean(),
  accessScope: z.nativeEnum(KnowledgeAccessScope).optional(),
});

@ApiTags('Technical Services')
@Controller('technical-services')
export class TechnicalServicesController {
  constructor(
    @Inject(TechnicalServicesService)
    private readonly technicalServicesService: TechnicalServicesService,
  ) {}

  @Public()
  @Get('providers')
  @ApiOperation({ summary: 'List authorised technical service provider organisations' })
  listProviders(@Query('location') location?: string) {
    return this.technicalServicesService.listProviders(location);
  }

  @Public()
  @Get('knowledge')
  @ApiOperation({ summary: 'List approved maritime continuity knowledge records' })
  listKnowledge(@CurrentUser() viewer?: AuthenticatedUser) {
    return this.technicalServicesService.listKnowledgeRecords(viewer);
  }

  @Post('knowledge/:id/review')
  @ApiOperation({ summary: 'Authorised review and approval of knowledge continuity record' })
  reviewKnowledge(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(ReviewKnowledgeSchema))
    body: z.infer<typeof ReviewKnowledgeSchema>,
  ) {
    return this.technicalServicesService.reviewKnowledgeRecord(id, user, body);
  }

  @Public()
  @Get('requests')
  @ApiOperation({ summary: 'List technical service requests (restricted details redacted unless authorised)' })
  listRequests(
    @CurrentUser() viewer?: AuthenticatedUser,
    @Query('categoryId') categoryId?: string,
    @Query('status') status?: ServiceRequestStatus,
    @Query('mine') mine?: string,
  ) {
    return this.technicalServicesService.listRequests(viewer, {
      categoryId,
      status,
      mine: mine === 'true',
    });
  }

  @Public()
  @Get('requests/:id')
  @ApiOperation({ summary: 'View technical service request detail with access-scoped restricted data' })
  getRequest(@Param('id') id: string, @CurrentUser() viewer?: AuthenticatedUser) {
    return this.technicalServicesService.getRequestDetail(id, viewer);
  }

  @Roles(UserRole.EMPLOYER, UserRole.ADMIN)
  @Post('requests')
  @ApiOperation({ summary: 'Create a technical service request' })
  createRequest(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(CreateTechnicalServiceRequestSchema))
    body: CreateTechnicalServiceRequestInput,
  ) {
    return this.technicalServicesService.createRequest(user, body);
  }

  @Roles(UserRole.SERVICE_PROVIDER)
  @Post('requests/:id/respond')
  @ApiOperation({ summary: 'Service provider submits response to a technical service request' })
  respond(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(ProviderResponseSchema))
    body: z.infer<typeof ProviderResponseSchema>,
  ) {
    return this.technicalServicesService.respondAsProvider(id, user, body);
  }

  @Roles(UserRole.EMPLOYER)
  @Post('requests/:id/assign')
  @ApiOperation({ summary: 'Requesting organisation assigns a service provider' })
  assign(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(AssignProviderSchema))
    body: z.infer<typeof AssignProviderSchema>,
  ) {
    return this.technicalServicesService.assignProvider(id, user, body.assignmentId);
  }

  @Roles(UserRole.SERVICE_PROVIDER, UserRole.EMPLOYER)
  @Post('requests/:id/updates')
  @ApiOperation({ summary: 'Record an operational/coordination update on an assigned request' })
  addUpdate(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(AddUpdateSchema)) body: z.infer<typeof AddUpdateSchema>,
  ) {
    return this.technicalServicesService.addUpdate(id, user, body);
  }

  @Roles(UserRole.EMPLOYER)
  @Post('requests/:id/resolve')
  @ApiOperation({ summary: 'Authorised organisation representative confirms outcome and creates resolution' })
  resolve(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(ResolveSchema)) body: z.infer<typeof ResolveSchema>,
  ) {
    return this.technicalServicesService.resolveAndConfirm(id, user, body);
  }
}

