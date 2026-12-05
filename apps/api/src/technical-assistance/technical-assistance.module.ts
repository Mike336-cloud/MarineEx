import { Module } from '@nestjs/common';
import { TechnicalAssistanceController } from './technical-assistance.controller';
import { TechnicalAssistanceService } from './technical-assistance.service';

@Module({
  controllers: [TechnicalAssistanceController],
  providers: [TechnicalAssistanceService],
  exports: [TechnicalAssistanceService],
})
export class TechnicalAssistanceModule {}

