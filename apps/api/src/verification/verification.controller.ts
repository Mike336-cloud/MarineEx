import { Body, Controller, Get, Inject, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { VerificationTargetType } from '@marinex/shared';
import { z } from 'zod';
import { AuthenticatedUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { VerificationService } from './verification.service';

const SubmitVerificationSchema = z.object({
  targetType: z.nativeEnum(VerificationTargetType),
  targetId: z.string().min(1),
  evidenceSummary: z.string().trim().min(10).max(2000),
  evidenceUrl: z.string().trim().max(500).optional().nullable(),
});

@ApiTags('Verification')
@Controller('verification')
export class VerificationController {
  constructor(
    @Inject(VerificationService) private readonly verificationService: VerificationService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Submit verification evidence for admin review' })
  submit(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(SubmitVerificationSchema))
    body: z.infer<typeof SubmitVerificationSchema>,
  ) {
    return this.verificationService.submitEvidence(user, body);
  }

  @Get('mine')
  @ApiOperation({ summary: 'List verification submissions created by current user' })
  listMine(@CurrentUser() user: AuthenticatedUser) {
    return this.verificationService.listMine(user.id);
  }
}

