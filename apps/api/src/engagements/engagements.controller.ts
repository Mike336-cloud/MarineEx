import { Body, Controller, Get, Inject, Param, Patch, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CreateMilestoneSchema,
  CreateReviewSchema,
  SubmitDeliverableSchema,
  UserRole,
} from '@marinex/shared';
import { z } from 'zod';
import { AuthenticatedUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { EngagementsService } from './engagements.service';

const RevisionSchema = z.object({
  deliverableId: z.string().optional(),
  reviewNotes: z.string().trim().min(5).max(1500),
});

const CompleteSchema = z.object({
  reviewNotes: z.string().trim().max(1500).optional(),
});

const DisputeSchema = z.object({
  reason: z.string().trim().min(5).max(200),
  details: z.string().trim().min(10).max(2000),
});

@ApiTags('Engagements')
@Controller('engagements')
export class EngagementsController {
  constructor(
    @Inject(EngagementsService) private readonly engagementsService: EngagementsService,
  ) {}

  @Get('mine')
  @ApiOperation({ summary: 'List engagements for current candidate or employer organisation' })
  listMine(@CurrentUser() user: AuthenticatedUser) {
    return this.engagementsService.listMine(user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get engagement details, milestones, deliverables, and reviews' })
  getDetail(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.engagementsService.getDetail(id, user);
  }

  @Roles(UserRole.CANDIDATE)
  @Patch(':id/accept')
  @ApiOperation({ summary: 'Candidate accepts a pending engagement' })
  acceptPending(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.engagementsService.acceptPending(id, user);
  }

  @Roles(UserRole.EMPLOYER)
  @Post(':id/milestones')
  @ApiOperation({ summary: 'Employer creates an engagement milestone' })
  createMilestone(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(CreateMilestoneSchema))
    body: z.infer<typeof CreateMilestoneSchema>,
  ) {
    return this.engagementsService.createMilestone(id, user, body);
  }

  @Roles(UserRole.CANDIDATE)
  @Post(':id/deliverables')
  @ApiOperation({ summary: 'Candidate submits a deliverable for review' })
  submitDeliverable(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(SubmitDeliverableSchema))
    body: z.infer<typeof SubmitDeliverableSchema>,
  ) {
    return this.engagementsService.submitDeliverable(id, user, body);
  }

  @Roles(UserRole.EMPLOYER)
  @Post(':id/request-revision')
  @ApiOperation({ summary: 'Employer requests deliverable revision' })
  requestRevision(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(RevisionSchema)) body: z.infer<typeof RevisionSchema>,
  ) {
    return this.engagementsService.requestRevision(id, user, body);
  }

  @Roles(UserRole.EMPLOYER)
  @Post(':id/complete')
  @ApiOperation({ summary: 'Employer approves deliverables and completes engagement' })
  approveCompletion(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(CompleteSchema)) body: z.infer<typeof CompleteSchema>,
  ) {
    return this.engagementsService.approveCompletion(id, user, body.reviewNotes);
  }

  @Post(':id/reviews')
  @ApiOperation({ summary: 'Submit post-completion review' })
  submitReview(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(CreateReviewSchema)) body: z.infer<typeof CreateReviewSchema>,
  ) {
    return this.engagementsService.submitReview(id, user, body);
  }

  @Post(':id/disputes')
  @ApiOperation({ summary: 'Raise a formal engagement dispute for admin review' })
  raiseDispute(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(DisputeSchema)) body: z.infer<typeof DisputeSchema>,
  ) {
    return this.engagementsService.raiseDispute(id, user, body);
  }
}

