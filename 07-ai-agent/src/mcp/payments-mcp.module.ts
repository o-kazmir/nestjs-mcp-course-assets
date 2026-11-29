import { Module, UseGuards } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { McpModule } from '@nestjs/mcp';
import { AnalyticsModule } from '../analytics/analytics.module.js';
import { ApiKeyGuard } from '../auth/api-key.guard.js';
import { FlagsModule } from '../flags/flags.module.js';
import { SqlModule } from '../sql/sql.module.js';
import { FlagTool } from './flag-tool.js';
import { PaymentPrompts } from './payment-prompts.js';
import { PaymentResources } from './payment-resources.js';
import { PaymentTools } from './payment-tools.js';
import { SqlTool } from './sql-tool.js';
import { ToolCallLogger } from './tool-call-logger.interceptor.js';

@Module({
  imports: [
    AnalyticsModule,
    SqlModule,
    FlagsModule,
    McpModule.forRoot({
      name: 'payments',
      version: '1.0.0',
      instructions:
        'Аналітика платежів інтернет-магазину за даними вебхуків платіжного провайдера. ' +
        'Інструменти повертають суми в гривнях, час - у UTC.',
      // Ендпоінт POST /mcp - звичайний контролер, тож і guard на ньому звичайний
      decorators: [UseGuards(ApiKeyGuard)],
      http: {
        // Захист від DNS rebinding: сторінка в браузері не дістанеться до localhost-сервера
        allowedHosts: ['localhost', '127.0.0.1'],
      },
    }),
  ],
  providers: [
    PaymentTools,
    PaymentResources,
    PaymentPrompts,
    SqlTool,
    FlagTool,
    { provide: APP_INTERCEPTOR, useClass: ToolCallLogger },
  ],
  // Ті самі інструменти потрібні агенту в ReportsModule
  exports: [PaymentTools],
})
export class PaymentsMcpModule {}
