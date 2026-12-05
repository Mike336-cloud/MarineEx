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
  CreateOpportunityInput,
  CreateOpportunitySchema,
  OpportunityStatus,
  OpportunityType,
  UserRole,
  WorkMode,
} from '@marinex/shared';
import { z } from 'zod';
import { AuthenticatedUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { OpportunitiesService } from './opportunities.service';

const UpdateOpportunitySchema = CreateOpportunitySchema.partial();
const TransitionStatusSchema = z.object({
  status: z.nativeEnum(OpportunityStatus),
});

@ApiTags('Opportunities')
@Controller('opportunities')
export class OpportunitiesController {
  constructor(
    @Inject(OpportunitiesService) private readonly opportunitiesService: OpportunitiesService,
  ) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Browse and search published maritime opportunities' })
  listPublic(
    @Query('search') search?: string,
    @Query('opportunityType') opportunityType?: OpportunityType,
    @Query('workMode') workMode?: WorkMode,
    @Query('location') location?: string,
    @Query('skill') skill?: string,
    @Query('sort') sort?: 'newest' | 'deadline',
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.opportunitiesService.listPublic({
      search,
      opportunityType,
      workMode,
      location,
      skill,
      sort,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 12,
    });
  }

  @Roles(UserRole.EMPLOYER)
  @Get('mine')
  @ApiOperation({ summary: 'List opportunities belonging to the authenticated employer organisation' })
  listMine(@CurrentUser() user: AuthenticatedUser) {
    return this.opportunitiesService.listEmployerOpportunities(user);
  }

  @Roles(UserRole.CANDIDATE)
  @Get('saved')
  @ApiOperation({ summary: 'List candidate saved opportunities' })
  listSaved(@CurrentUser() user: AuthenticatedUser) {
    return this.opportunitiesService.listSaved(user.id);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get opportunity details by ID or slug' })
  getDetail(
    @Param('id') id: string,
    @CurrentUser() viewer?: AuthenticatedUser,
  ) {
    return this.opportunitiesService.getDetail(id, viewer);
  }

  @Roles(UserRole.EMPLOYER)
  @Post()
  @ApiOperation({ summary: 'Create a new maritime opportunity' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(CreateOpportunitySchema)) body: CreateOpportunityInput,
  ) {
    return this.opportunitiesService.create(user, body);
  }

  @Roles(UserRole.EMPLOYER)
  @Patch(':id')
  @ApiOperation({ summary: 'Edit an owned opportunity' })
  update(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(UpdateOpportunitySchema))
    body: Partial<CreateOpportunityInput>,
  ) {
    return this.opportunitiesService.update(id, user, body);
  }

  @Roles(UserRole.EMPLOYER)
  @Patch(':id/status')
  @ApiOperation({ summary: 'Transition opportunity lifecycle status' })
  transitionStatus(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(TransitionStatusSchema)) body: { status: OpportunityStatus },
  ) {
    return this.opportunitiesService.transitionStatus(id, user, body.status);
  }

  @Roles(UserRole.CANDIDATE)
  @Post(':id/save')
  @ApiOperation({ summary: 'Toggle bookmark on an opportunity' })
  toggleSave(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.opportunitiesService.toggleSave(id, user.id);
  }
}

