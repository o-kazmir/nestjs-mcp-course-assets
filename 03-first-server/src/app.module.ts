import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module.js';
import { PaymentsMcpModule } from './mcp/payments-mcp.module.js';
import { WebhooksModule } from './webhooks/webhooks.module.js';

@Module({
  imports: [DatabaseModule, WebhooksModule, PaymentsMcpModule],
})
export class AppModule {}
