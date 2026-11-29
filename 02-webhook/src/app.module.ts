import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module.js';
import { WebhooksModule } from './webhooks/webhooks.module.js';

@Module({
  imports: [DatabaseModule, WebhooksModule],
})
export class AppModule {}
