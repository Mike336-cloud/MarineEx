import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  BulkImportMachinerySchema,
  CreateMachineryCategorySchema,
  CreateMachineryComponentSchema,
  CreateMachineryInput,
  CreateMachineryManufacturerSchema,
  CreateMachineryModelSchema,
  CreateMachineryResourceSchema,
  CreateMachinerySchema,
  KnowledgeLearningLevel,
  KnowledgeReviewDecision,
  MachineryKnowledgeStatus,
  MachineryResourceType,
  UpsertMachinerySectionSchema,
  UserRole,
} from '@marinex/shared';
import { z } from 'zod';
import { AuthenticatedUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { MachineryService } from './machinery.service';

const ContributeMachinerySchema = CreateMachinerySchema.extend({
  submitForReview: z.boolean().optional(),
});

const ReviewMachinerySchema = z.object({
  decision: z.nativeEnum(KnowledgeReviewDecision),
  notes: z.string().trim().min(5).max(1500),
  publishNow: z.boolean().optional(),
});

const TransitionMachineryStatusSchema = z.object({
  status: z.nativeEnum(MachineryKnowledgeStatus),
});

const VerifyResourceSchema = z.object({
  approve: z.boolean(),
});

const LinkSkillSchema = z.object({
  skillId: z.string().min(1),
  relevanceNotes: z.string().trim().max(500).optional(),
});

const LinkTrainingSchema = z.object({
  trainingOpportunityId: z.string().min(1),
  notes: z.string().trim().max(500).optional(),
});

@ApiTags('Machinery Knowledge Hub')
@Controller('machinery')
export class MachineryController {
  constructor(
    @Inject(MachineryService) private readonly machineryService: MachineryService,
  ) {}

  @Public()
  @Get('categories')
  @ApiOperation({ summary: 'List active machinery categories' })
  listCategories() {
    return this.machineryService.listCategories();
  }

  @Public()
  @Get('manufacturers')
  @ApiOperation({ summary: 'List verified machinery manufacturers' })
  listManufacturers() {
    return this.machineryService.listManufacturers();
  }

  @Public()
  @Get('suggestions')
  @ApiOperation({ summary: 'Search autocomplete suggestions for machinery and components' })
  getSuggestions(@Query('q') q = '') {
    return this.machineryService.getSuggestions(q);
  }

  @Public()
  @Get('resources')
  @ApiOperation({ summary: 'Browse verified technical resources library' })
  listResources(
    @Query('machineryId') machineryId?: string,
    @Query('categoryId') categoryId?: string,
    @Query('manufacturerId') manufacturerId?: string,
    @Query('resourceType') resourceType?: MachineryResourceType,
    @Query('officialOnly') officialOnly?: string,
  ) {
    return this.machineryService.listResources({
      machineryId,
      categoryId,
      manufacturerId,
      resourceType,
      officialOnly: officialOnly === 'true',
    });
  }

  @Roles(UserRole.ADMIN)
  @Get('admin/all')
  @ApiOperation({ summary: 'Admin list of all machinery records across all workflow statuses' })
  adminListAll() {
    return this.machineryService.adminListAll();
  }

  @Roles(UserRole.ADMIN)
  @Get('admin/resources')
  @ApiOperation({ summary: 'Admin list of all technical resources including pending review' })
  adminListResources() {
    return this.machineryService.adminListResources();
  }

  @Roles(UserRole.ADMIN)
  @Post('admin/categories')
  @ApiOperation({ summary: 'Admin creates a machinery category' })
  createCategory(
    @CurrentUser() admin: AuthenticatedUser,
    @Body(new ZodValidationPipe(CreateMachineryCategorySchema))
    body: z.infer<typeof CreateMachineryCategorySchema>,
  ) {
    return this.machineryService.createCategory(admin.id, body);
  }

  @Roles(UserRole.ADMIN)
  @Post('admin/manufacturers')
  @ApiOperation({ summary: 'Admin creates a verified machinery manufacturer' })
  createManufacturer(
    @CurrentUser() admin: AuthenticatedUser,
    @Body(new ZodValidationPipe(CreateMachineryManufacturerSchema))
    body: z.infer<typeof CreateMachineryManufacturerSchema>,
  ) {
    return this.machineryService.createManufacturer(admin.id, body);
  }

  @Roles(UserRole.ADMIN)
  @Post('admin/models')
  @ApiOperation({ summary: 'Admin creates a machinery model linked to a manufacturer' })
  createModel(
    @CurrentUser() admin: AuthenticatedUser,
    @Body(new ZodValidationPipe(CreateMachineryModelSchema))
    body: z.infer<typeof CreateMachineryModelSchema>,
  ) {
    return this.machineryService.createModel(admin.id, body);
  }

  @Roles(UserRole.ADMIN)
  @Post('admin/bulk-import')
  @ApiOperation({ summary: 'Bulk import machinery metadata strictly as unpublished DRAFT records' })
  bulkImport(
    @CurrentUser() admin: AuthenticatedUser,
    @Body(new ZodValidationPipe(BulkImportMachinerySchema))
    body: z.infer<typeof BulkImportMachinerySchema>,
  ) {
    return this.machineryService.bulkImportDrafts(admin.id, body.items);
  }

  @Roles(UserRole.ADMIN)
  @Post('admin/items')
  @ApiOperation({ summary: 'Admin creates a new draft machinery profile' })
  adminCreate(
    @CurrentUser() admin: AuthenticatedUser,
    @Body(new ZodValidationPipe(CreateMachinerySchema)) body: CreateMachineryInput,
  ) {
    return this.machineryService.adminCreateMachinery(admin.id, body);
  }

  @Roles(UserRole.ADMIN)
  @Patch('admin/items/:id')
  @ApiOperation({ summary: 'Admin edits machinery metadata and records version history' })
  adminUpdate(
    @Param('id') id: string,
    @CurrentUser() admin: AuthenticatedUser,
    @Body(new ZodValidationPipe(CreateMachinerySchema.partial()))
    body: Partial<CreateMachineryInput>,
  ) {
    return this.machineryService.adminUpdateMachinery(id, admin.id, body);
  }

  @Roles(UserRole.ADMIN)
  @Post('admin/items/:id/components')
  @ApiOperation({ summary: 'Admin adds a searchable component to a machinery profile' })
  addComponent(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(CreateMachineryComponentSchema))
    body: z.infer<typeof CreateMachineryComponentSchema>,
  ) {
    return this.machineryService.addComponent(id, body);
  }

  @Roles(UserRole.ADMIN)
  @Put('admin/items/:id/sections')
  @ApiOperation({ summary: 'Admin creates or updates a knowledge section by learning level' })
  upsertSection(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpsertMachinerySectionSchema))
    body: z.infer<typeof UpsertMachinerySectionSchema>,
  ) {
    return this.machineryService.upsertSection(id, body);
  }

  @Roles(UserRole.ADMIN)
  @Post('admin/items/:id/skills')
  @ApiOperation({ summary: 'Admin links a platform skill to machinery' })
  linkSkill(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(LinkSkillSchema)) body: z.infer<typeof LinkSkillSchema>,
  ) {
    return this.machineryService.linkSkill(id, body.skillId, body.relevanceNotes);
  }

  @Roles(UserRole.ADMIN)
  @Post('admin/items/:id/training')
  @ApiOperation({ summary: 'Admin links a training opportunity to machinery' })
  linkTraining(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(LinkTrainingSchema)) body: z.infer<typeof LinkTrainingSchema>,
  ) {
    return this.machineryService.linkTraining(id, body.trainingOpportunityId, body.notes);
  }

  @Roles(UserRole.ADMIN, UserRole.SERVICE_PROVIDER)
  @Post('admin/items/:id/review')
  @ApiOperation({ summary: 'Authorised reviewer approves, requests changes, or rejects machinery submission (self-approval blocked)' })
  reviewMachinery(
    @Param('id') id: string,
    @CurrentUser() reviewer: AuthenticatedUser,
    @Body(new ZodValidationPipe(ReviewMachinerySchema))
    body: z.infer<typeof ReviewMachinerySchema>,
  ) {
    return this.machineryService.reviewMachinery(id, reviewer, body);
  }

  @Roles(UserRole.ADMIN)
  @Patch('admin/items/:id/status')
  @ApiOperation({ summary: 'Admin transitions machinery publication status' })
  transitionStatus(
    @Param('id') id: string,
    @CurrentUser() admin: AuthenticatedUser,
    @Body(new ZodValidationPipe(TransitionMachineryStatusSchema))
    body: z.infer<typeof TransitionMachineryStatusSchema>,
  ) {
    return this.machineryService.transitionStatus(id, admin, body.status);
  }

  @Roles(UserRole.ADMIN)
  @Patch('admin/resources/:id/verify')
  @ApiOperation({ summary: 'Admin verifies or rejects a submitted technical resource' })
  verifyResource(
    @Param('id') id: string,
    @CurrentUser() admin: AuthenticatedUser,
    @Body(new ZodValidationPipe(VerifyResourceSchema))
    body: z.infer<typeof VerifyResourceSchema>,
  ) {
    return this.machineryService.verifyResource(id, admin, body);
  }

  @Post('contribute')
  @ApiOperation({ summary: 'Contributor submits a draft or under-review machinery profile (never directly published)' })
  contribute(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(ContributeMachinerySchema))
    body: z.infer<typeof ContributeMachinerySchema>,
  ) {
    return this.machineryService.contributeMachinery(user, body);
  }

  @Post(':id/resources')
  @ApiOperation({ summary: 'Submit a technical reference for verification review' })
  submitResource(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(CreateMachineryResourceSchema))
    body: z.infer<typeof CreateMachineryResourceSchema>,
  ) {
    return this.machineryService.submitResource(id, user, body);
  }

  @Public()
  @Get()
  @ApiOperation({ summary: 'Search and filter published machinery profiles' })
  listPublic(
    @Query('search') search?: string,
    @Query('categoryId') categoryId?: string,
    @Query('categoryCode') categoryCode?: string,
    @Query('manufacturerId') manufacturerId?: string,
    @Query('industry') industry?: string,
    @Query('learningLevel') learningLevel?: KnowledgeLearningLevel,
    @Query('sort') sort?: 'relevance' | 'recent',
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.machineryService.listPublic({
      search,
      categoryId,
      categoryCode,
      manufacturerId,
      industry,
      learningLevel,
      sort,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 12,
    });
  }

  @Public()
  @Get(':idOrSlug')
  @ApiOperation({ summary: 'View full machinery profile with components, learning levels, skills, and verified references' })
  getDetail(@Param('idOrSlug') idOrSlug: string, @CurrentUser() viewer?: AuthenticatedUser) {
    return this.machineryService.getDetail(idOrSlug, viewer);
  }
}

