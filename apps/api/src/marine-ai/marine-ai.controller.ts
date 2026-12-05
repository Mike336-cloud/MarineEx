import { Body, Controller, HttpCode, HttpStatus, Inject, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AskMarineAiInput, AskMarineAiSchema } from '@marinex/shared';
import { Public } from '../common/decorators/public.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { MarineAiService } from './marine-ai.service';

@ApiTags('Marine Engineering AI Assistant')
@Controller('marine-ai')
export class MarineAiController {
  constructor(@Inject(MarineAiService) private readonly marineAiService: MarineAiService) {}

  @Public()
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  @Post('ask')
  @ApiOperation({ summary: 'Ask the grounded Marine Engineering AI Assistant' })
  ask(@Body(new ZodValidationPipe(AskMarineAiSchema)) body: AskMarineAiInput) {
    return this.marineAiService.ask(body);
  }
}

