import { Module } from '@nestjs/common';
import { PaymentAnalyticsService } from './payment-analytics.service.js';

@Module({
  providers: [PaymentAnalyticsService],
  exports: [PaymentAnalyticsService],
})
export class AnalyticsModule {}
