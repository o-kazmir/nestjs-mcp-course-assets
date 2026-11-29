import { Module } from '@nestjs/common';
import { PaymentEventsService } from './payment-events.service.js';
import { WebhooksController } from './webhooks.controller.js';

@Module({
  controllers: [WebhooksController],
  providers: [PaymentEventsService],
})
export class WebhooksModule {}
