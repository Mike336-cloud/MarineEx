import { Body, Controller, Inject, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { AuthenticatedUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AdminService } from './admin.service';

const FileReportSchema = z.object({
  targetType: z.string().trim().min(2).max(60),
  targetId: z.string().min(1),
  reason: z.string().trim().min(3).max(200),
  details: z.string().trim().min(10).max(2000),
});

@ApiTags('Reports')
@Controller('reports')
export class ReportsController {
  constructor(@Inject(AdminService) private readonly adminService: AdminService) {}

  @Post()
  @ApiOperation({ summary: 'File a moderation report for admin review' })
  fileReport(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(FileReportSchema)) body: z.infer<typeof FileReportSchema>,
  ) {
    return this.adminService.fileReport(user.id, body);
  }
}

