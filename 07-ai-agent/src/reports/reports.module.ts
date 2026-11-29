import { Module } from '@nestjs/common';
import { anthropic } from '@ai-sdk/anthropic';
import { AiModule } from '@nestjs/ai';
import { PaymentsMcpModule } from '../mcp/payments-mcp.module.js';
import { ReportsController } from './reports.controller.js';
import { ReportsService } from './reports.service.js';

@Module({
  imports: [
    PaymentsMcpModule,
    AiModule.forRoot({
      // Ключ береться з ANTHROPIC_API_KEY у момент виклику, тож без нього
      // застосунок усе одно стартує, а тести підміняють модель на FakeModel
      models: { default: anthropic('claude-sonnet-5-5') },
      defaults: { timeout: '60s', budget: { maxTokens: 50_000 } },
    }),
  ],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}
