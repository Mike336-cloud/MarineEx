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
  AddUserSkillSchema,
  AvailabilityStatus,
  ProficiencyLevel,
  UpdateCandidateProfileSchema,
  UserRole,
  WorkMode,
} from '@marinex/shared';
import { z } from 'zod';
import { AuthenticatedUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { ProfilesService } from './profiles.service';

const AddQualificationSchema = z.object({
  title: z.string().trim().min(2).max(160),
  institution: z.string().trim().min(2).max(160),
  level: z.string().trim().min(2).max(80),
  obtainedYear: z.coerce.number().int().min(1960).max(2035),
  evidenceUrl: z.string().trim().max(500).optional().nullable(),
});

const AddCertificateSchema = z.object({
  name: z.string().trim().min(2).max(160),
  issuingBody: z.string().trim().min(2).max(160),
  certificateNumber: z.string().trim().max(80).optional().nullable(),
  issuedAt: z.string().min(1),
  expiresAt: z.string().optional().nullable(),
  evidenceUrl: z.string().trim().max(500).optional().nullable(),
});

const AddExperienceSchema = z.object({
  title: z.string().trim().min(2).max(160),
  organisationName: z.string().trim().min(2).max(160),
  vesselOrFacilityType: z.string().trim().max(120).optional().nullable(),
  startDate: z.string().min(1),
  endDate: z.string().optional().nullable(),
  isCurrent: z.boolean().optional(),
  description: z.string().trim().min(10).max(2000),
});

const AddPortfolioSchema = z.object({
  title: z.string().trim().min(2).max(160),
  summary: z.string().trim().min(10).max(2000),
  projectUrl: z.string().trim().max(500).optional().nullable(),
  category: z.string().trim().min(2).max(100),
  completedAt: z.string().optional().nullable(),
});

@ApiTags('Profiles')
@Controller('profiles')
export class ProfilesController {
  constructor(@Inject(ProfilesService) private readonly profilesService: ProfilesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Browse public maritime candidate profiles' })
  listPublic(
    @Query('search') search?: string,
    @Query('skill') skill?: string,
    @Query('location') location?: string,
    @Query('availability') availability?: AvailabilityStatus,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.profilesService.listPublicProfiles({
      search,
      skill,
      location,
      availability,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 12,
    });
  }

  @Roles(UserRole.CANDIDATE)
  @Get('me')
  @ApiOperation({ summary: 'Get authenticated candidate full profile' })
  getMe(@CurrentUser() user: AuthenticatedUser) {
    return this.profilesService.getMyProfile(user.id);
  }

  @Roles(UserRole.CANDIDATE)
  @Patch('me')
  @ApiOperation({ summary: 'Update authenticated candidate profile and availability' })
  updateMe(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(UpdateCandidateProfileSchema))
    body: {
      headline: string;
      bio: string;
      location: string;
      phone?: string | null;
      yearsExperience: number;
      cadetsLevel?: string | null;
      isPublic: boolean;
      seafarerNoticeAccepted: boolean;
      availabilityStatus?: AvailabilityStatus;
      preferredWorkMode?: WorkMode;
      hoursPerWeek?: number | null;
    },
  ) {
    return this.profilesService.updateMyProfile(user.id, body);
  }

  @Roles(UserRole.CANDIDATE)
  @Post('me/skills')
  @ApiOperation({ summary: 'Add or update a skill on candidate profile' })
  addSkill(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(AddUserSkillSchema))
    body: { skillId: string; proficiency: ProficiencyLevel; yearsUsed: number },
  ) {
    return this.profilesService.addSkill(user.id, body);
  }

  @Roles(UserRole.CANDIDATE)
  @Delete('me/skills/:skillId')
  @ApiOperation({ summary: 'Remove a skill from candidate profile' })
  removeSkill(@CurrentUser() user: AuthenticatedUser, @Param('skillId') skillId: string) {
    return this.profilesService.removeSkill(user.id, skillId);
  }

  @Roles(UserRole.CANDIDATE)
  @Post('me/qualifications')
  @ApiOperation({ summary: 'Add a qualification record' })
  addQualification(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(AddQualificationSchema))
    body: z.infer<typeof AddQualificationSchema>,
  ) {
    return this.profilesService.addQualification(user.id, body);
  }

  @Roles(UserRole.CANDIDATE)
  @Delete('me/qualifications/:id')
  removeQualification(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.profilesService.removeQualification(user.id, id);
  }

  @Roles(UserRole.CANDIDATE)
  @Post('me/certificates')
  @ApiOperation({ summary: 'Add a maritime certificate record' })
  addCertificate(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(AddCertificateSchema))
    body: z.infer<typeof AddCertificateSchema>,
  ) {
    return this.profilesService.addCertificate(user.id, body);
  }

  @Roles(UserRole.CANDIDATE)
  @Delete('me/certificates/:id')
  removeCertificate(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.profilesService.removeCertificate(user.id, id);
  }

  @Roles(UserRole.CANDIDATE)
  @Post('me/experience')
  @ApiOperation({ summary: 'Add sea or workshop experience record' })
  addExperience(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(AddExperienceSchema))
    body: z.infer<typeof AddExperienceSchema>,
  ) {
    return this.profilesService.addExperience(user.id, body);
  }

  @Roles(UserRole.CANDIDATE)
  @Delete('me/experience/:id')
  removeExperience(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.profilesService.removeExperience(user.id, id);
  }

  @Roles(UserRole.CANDIDATE)
  @Post('me/portfolio')
  @ApiOperation({ summary: 'Add a portfolio item' })
  addPortfolio(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(AddPortfolioSchema))
    body: z.infer<typeof AddPortfolioSchema>,
  ) {
    return this.profilesService.addPortfolioItem(user.id, body);
  }

  @Roles(UserRole.CANDIDATE)
  @Delete('me/portfolio/:id')
  removePortfolio(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.profilesService.removePortfolioItem(user.id, id);
  }

  @Public()
  @Get(':userId')
  @ApiOperation({ summary: 'View candidate profile by user ID' })
  getByUserId(
    @Param('userId') userId: string,
    @CurrentUser() viewer?: AuthenticatedUser,
  ) {
    return this.profilesService.getProfileByUserId(userId, viewer);
  }
}

