import { Module } from '@nestjs/common';
import { MarineAiController } from './marine-ai.controller';
import { MarineAiService } from './marine-ai.service';

@Module({
  controllers: [MarineAiController],
  providers: [MarineAiService],
  exports: [MarineAiService],
})
export class MarineAiModule {}

