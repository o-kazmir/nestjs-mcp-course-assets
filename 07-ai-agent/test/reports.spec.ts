import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { FakeModel, overrideModels } from '@nestjs/ai/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { ReportsService } from '../src/reports/reports.service.js';
import { PaymentEventsService } from '../src/webhooks/payment-events.service.js';
import { failed, succeeded } from './events.js';

describe('daily report agent', () => {
  let app: INestApplication;
  // Модель без мережі: спершу "просить" інструмент, потім пише звіт
  const model = new FakeModel([
    { toolCalls: [{ name: 'get_payment_stats', input: { from: '2026-11-20', to: '2026-11-20' } }] },
    'Відмов 33,3% (1 із 3).',
  ]);

  beforeAll(async () => {
    const builder = Test.createTestingModule({ imports: [AppModule] });
    const moduleRef = await overrideModels(builder, { default: model }).compile();
    app = moduleRef.createNestApplication();
    await app.init();

    const events = app.get(PaymentEventsService);
    events.handle(succeeded('pay_10001', '2026-11-20T10:00:00.000Z'));
    events.handle(succeeded('pay_10002', '2026-11-20T11:00:00.000Z'));
    events.handle(failed('pay_10003', '2026-11-20T12:00:00.000Z'));
  });

  afterAll(async () => {
    await app.close();
  });

  it('calls our real tool and writes the report from its result', async () => {
    const result = await app.get(ReportsService).dailyReport('2026-11-20');

    expect(result).toEqual({ report: 'Відмов 33,3% (1 із 3).', toolCalls: ['get_payment_stats'] });

    // Модель отримала справжні цифри з SQLite, а не вигадані
    const [toolResult] = model.calls[1].toolResults;
    expect(toolResult.output).toMatchObject({
      rows: [{ key: '2026-11-20', total: 3, failed: 1, failure_rate_percent: 33.3 }],
    });
  });

  it('offers the model only the tools we listed', () => {
    expect(model.calls[0].tools.sort()).toEqual([
      'find_suspicious_customers',
      'get_customer_history',
      'get_payment_stats',
      'list_failed_payments',
    ]);
  });
});
