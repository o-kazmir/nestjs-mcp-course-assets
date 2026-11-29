import { Module } from '@nestjs/common';
import { McpModule } from '@nestjs/mcp';
import { AnalyticsModule } from '../analytics/analytics.module.js';
import { PaymentPrompts } from './payment-prompts.js';
import { PaymentResources } from './payment-resources.js';
import { PaymentTools } from './payment-tools.js';

@Module({
  imports: [
    AnalyticsModule,
    McpModule.forRoot({
      name: 'payments',
      version: '1.0.0',
      instructions:
        'Аналітика платежів інтернет-магазину. Суми в гривнях, час у UTC. ' +
        'Дані надходять з вебхуків платіжного провайдера.',
    }),
  ],
  providers: [PaymentTools, PaymentResources, PaymentPrompts],
})
export class PaymentsMcpModule {}
