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
  CreateTrainingOpportunityInput,
  CreateTrainingOpportunitySchema,
  TrainingApplicationStatus,
  TrainingDeliveryMode,
  UserRole,
} from '@marinex/shared';
import { z } from 'zod';
import { AuthenticatedUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { TrainingService } from './training.service';

const ApplyTrainingSchema = z.object({
  motivation: z.string().trim().min(10).max(1500),
});

const DecideTrainingAppSchema = z.object({
  status: z.enum([TrainingApplicationStatus.ADMITTED, TrainingApplicationStatus.REJECTED]),
});

const RecordCompletionSchema = z.object({
  traineeId: z.string().min(1),
  certificateRef: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(1000).optional(),
});

@ApiTags('Training')
@Controller('training')
export class TrainingController {
  constructor(@Inject(TrainingService) private readonly trainingService: TrainingService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Browse published maritime training opportunities' })
  listPublic(
    @Query('search') search?: string,
    @Query('deliveryMode') deliveryMode?: TrainingDeliveryMode,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.trainingService.listPublic({
      search,
      deliveryMode,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 12,
    });
  }

  @Roles(UserRole.TRAINING_PROVIDER)
  @Get('provider/workspace')
  @ApiOperation({ summary: 'Get training provider workspace courses, applications, and completions' })
  providerWorkspace(@CurrentUser() user: AuthenticatedUser) {
    return this.trainingService.listProviderWorkspace(user);
  }

  @Roles(UserRole.CANDIDATE)
  @Get('candidate/mine')
  @ApiOperation({ summary: 'Get candidate training applications and completion records' })
  candidateMine(@CurrentUser() user: AuthenticatedUser) {
    return this.trainingService.listCandidateTraining(user.id);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get training opportunity details' })
  getDetail(@Param('id') id: string, @CurrentUser() viewer?: AuthenticatedUser) {
    return this.trainingService.getDetail(id, viewer);
  }

  @Roles(UserRole.TRAINING_PROVIDER)
  @Post()
  @ApiOperation({ summary: 'Publish a maritime training opportunity' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(CreateTrainingOpportunitySchema))
    body: CreateTrainingOpportunityInput,
  ) {
    return this.trainingService.createOpportunity(user, body);
  }

  @Roles(UserRole.CANDIDATE)
  @Post(':id/apply')
  @ApiOperation({ summary: 'Apply for a training opportunity' })
  apply(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(ApplyTrainingSchema)) body: z.infer<typeof ApplyTrainingSchema>,
  ) {
    return this.trainingService.apply(id, user.id, body.motivation);
  }

  @Roles(UserRole.TRAINING_PROVIDER)
  @Patch('applications/:appId')
  @ApiOperation({ summary: 'Admit or reject a training application' })
  decideApplication(
    @Param('appId') appId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(DecideTrainingAppSchema))
    body: z.infer<typeof DecideTrainingAppSchema>,
  ) {
    return this.trainingService.decideApplication(appId, user, body.status);
  }

  @Roles(UserRole.TRAINING_PROVIDER)
  @Post(':id/records')
  @ApiOperation({ summary: 'Record training completion for an enrolled trainee' })
  recordCompletion(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(RecordCompletionSchema))
    body: z.infer<typeof RecordCompletionSchema>,
  ) {
    return this.trainingService.recordCompletion(id, user, body);
  }
}

