import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  ApplicationStatus,
  CreateApplicationInput,
  CreateApplicationSchema,
  UserRole,
} from '@marinex/shared';
import { z } from 'zod';
import { AuthenticatedUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { ApplicationsService } from './applications.service';

const EmployerTransitionSchema = z.object({
  status: z.nativeEnum(ApplicationStatus),
  offerTerms: z.string().trim().max(2000).optional(),
  offerAmount: z.coerce.number().positive().optional(),
  notes: z.string().trim().max(1000).optional(),
});

const RespondOfferSchema = z.object({
  accept: z.boolean(),
});

@ApiTags('Applications')
@Controller('applications')
export class ApplicationsController {
  constructor(
    @Inject(ApplicationsService) private readonly applicationsService: ApplicationsService,
  ) {}

  @Roles(UserRole.CANDIDATE)
  @Post('opportunity/:opportunityId')
  @ApiOperation({ summary: 'Submit candidate application and proposal to an opportunity' })
  apply(
    @Param('opportunityId') opportunityId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(CreateApplicationSchema)) body: CreateApplicationInput,
  ) {
    return this.applicationsService.apply(opportunityId, user.id, body);
  }

  @Roles(UserRole.CANDIDATE)
  @Get('mine')
  @ApiOperation({ summary: 'List authenticated candidate applications' })
  listMine(@CurrentUser() user: AuthenticatedUser) {
    return this.applicationsService.listMine(user.id);
  }

  @Roles(UserRole.EMPLOYER)
  @Get('employer')
  @ApiOperation({ summary: 'List all applications across employer organisations' })
  listEmployer(@CurrentUser() user: AuthenticatedUser) {
    return this.applicationsService.listEmployerApplications(user, false);
  }

  @Roles(UserRole.EMPLOYER)
  @Get('shortlist')
  @ApiOperation({ summary: 'List shortlisted applications across employer organisations' })
  listShortlist(@CurrentUser() user: AuthenticatedUser) {
    return this.applicationsService.listEmployerApplications(user, true);
  }

  @Roles(UserRole.EMPLOYER)
  @Get('opportunity/:opportunityId')
  @ApiOperation({ summary: 'List applications for an owned opportunity' })
  listForOpportunity(
    @Param('opportunityId') opportunityId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.applicationsService.listForOpportunity(opportunityId, user);
  }

  @Roles(UserRole.CANDIDATE)
  @Patch(':id/withdraw')
  @ApiOperation({ summary: 'Withdraw candidate application' })
  withdraw(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.applicationsService.withdraw(id, user.id);
  }

  @Roles(UserRole.EMPLOYER)
  @Patch(':id/status')
  @ApiOperation({ summary: 'Employer updates application status (review, shortlist, interview, offer, reject)' })
  transitionByEmployer(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(EmployerTransitionSchema))
    body: z.infer<typeof EmployerTransitionSchema>,
  ) {
    return this.applicationsService.transitionByEmployer(id, user, body.status, {
      offerTerms: body.offerTerms,
      offerAmount: body.offerAmount,
      notes: body.notes,
    });
  }

  @Roles(UserRole.CANDIDATE)
  @Post(':id/respond-offer')
  @ApiOperation({ summary: 'Candidate accepts or declines an offer' })
  respondToOffer(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(RespondOfferSchema)) body: { accept: boolean },
  ) {
    return this.applicationsService.respondToOffer(id, user.id, body.accept);
  }
}

