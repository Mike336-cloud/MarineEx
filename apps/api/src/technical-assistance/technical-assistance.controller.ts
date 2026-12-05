import { Body, Controller, Get, Inject, Param, Patch, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CreateTechnicalAssistanceInput,
  CreateTechnicalAssistanceRequestSchema,
  TechnicalAssistanceStatus,
  UserRole,
} from '@marinex/shared';
import { z } from 'zod';
import { AuthenticatedUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { TechnicalAssistanceService } from './technical-assistance.service';

const ManageAssistanceSchema = z.object({
  status: z.nativeEnum(TechnicalAssistanceStatus).optional(),
  liaisonId: z.string().nullable().optional(),
  resolutionNotes: z.string().trim().max(2000).nullable().optional(),
});

@ApiTags('Technical Assistance')
@Controller('technical-assistance')
export class TechnicalAssistanceController {
  constructor(
    @Inject(TechnicalAssistanceService)
    private readonly assistanceService: TechnicalAssistanceService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Submit a private technical assistance request' })
  submit(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(CreateTechnicalAssistanceRequestSchema))
    body: CreateTechnicalAssistanceInput,
  ) {
    return this.assistanceService.submitRequest(user, body);
  }

  @Get('mine')
  @ApiOperation({ summary: 'List technical assistance requests submitted by or assigned to current user' })
  listMine(@CurrentUser() user: AuthenticatedUser) {
    return this.assistanceService.listMine(user);
  }

  @Roles(UserRole.ADMIN)
  @Get('admin/all')
  @ApiOperation({ summary: 'Admin queue of all technical assistance requests and verified liaisons' })
  listAllForAdmin() {
    return this.assistanceService.listAllForAdmin();
  }

  @Get(':id')
  @ApiOperation({ summary: 'View private technical assistance request (requester, assigned liaison, or admin only)' })
  getDetail(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.assistanceService.getDetail(id, user);
  }

  @Patch(':id/manage')
  @ApiOperation({ summary: 'Admin or assigned liaison updates technical assistance status or notes' })
  manage(
    @Param('id') id: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Body(new ZodValidationPipe(ManageAssistanceSchema))
    body: z.infer<typeof ManageAssistanceSchema>,
  ) {
    return this.assistanceService.manageRequest(id, actor, body);
  }
}

