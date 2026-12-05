import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  @Public()
  @Get()
  @ApiOperation({ summary: 'Check API service health' })
  check() {
    return {
      status: 'ok',
      service: 'marinex-api',
      timestamp: new Date().toISOString(),
    };
  }
}

