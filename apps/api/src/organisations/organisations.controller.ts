import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CreateOrganisationSchema,
  OrganisationMemberRole,
  OrganisationType,
  UserRole,
} from '@marinex/shared';
import { z } from 'zod';
import { AuthenticatedUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { OrganisationsService } from './organisations.service';

const UpdateOrganisationSchema = CreateOrganisationSchema.partial();

const InviteMemberSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  memberRole: z.nativeEnum(OrganisationMemberRole).default(OrganisationMemberRole.MEMBER),
  jobTitle: z.string().trim().max(100).optional(),
});

@ApiTags('Organisations')
@Controller('organisations')
export class OrganisationsController {
  constructor(
    @Inject(OrganisationsService) private readonly organisationsService: OrganisationsService,
  ) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List organisations' })
  listPublic(@Query('type') type?: OrganisationType) {
    return this.organisationsService.listPublic(type);
  }

  @Get('mine')
  @ApiOperation({ summary: 'List organisations the authenticated user belongs to' })
  listMine(@CurrentUser() user: AuthenticatedUser) {
    return this.organisationsService.listMine(user.id);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get organisation details' })
  getById(@Param('id') id: string) {
    return this.organisationsService.getById(id);
  }

  @Roles(UserRole.EMPLOYER, UserRole.TRAINING_PROVIDER, UserRole.SERVICE_PROVIDER)
  @Post()
  @ApiOperation({ summary: 'Create a new organisation' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(CreateOrganisationSchema))
    body: z.infer<typeof CreateOrganisationSchema>,
  ) {
    return this.organisationsService.createOrganisation(user.id, body);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update organisation profile (owner/manager only)' })
  update(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(UpdateOrganisationSchema))
    body: z.infer<typeof UpdateOrganisationSchema>,
  ) {
    return this.organisationsService.updateOrganisation(id, user.id, body);
  }

  @Post(':id/members')
  @ApiOperation({ summary: 'Invite an existing platform user to the organisation' })
  inviteMember(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(InviteMemberSchema))
    body: z.infer<typeof InviteMemberSchema>,
  ) {
    return this.organisationsService.inviteMember(id, user.id, body);
  }

  @Delete(':id/members/:memberId')
  @ApiOperation({ summary: 'Remove an organisation member (owner only)' })
  removeMember(
    @Param('id') id: string,
    @Param('memberId') memberId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.organisationsService.removeMember(id, user.id, memberId);
  }
}

