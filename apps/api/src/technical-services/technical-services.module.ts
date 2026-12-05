import { Module } from '@nestjs/common';
import { TechnicalServicesController } from './technical-services.controller';
import { TechnicalServicesService } from './technical-services.service';

@Module({
  controllers: [TechnicalServicesController],
  providers: [TechnicalServicesService],
  exports: [TechnicalServicesService],
})
export class TechnicalServicesModule {}

