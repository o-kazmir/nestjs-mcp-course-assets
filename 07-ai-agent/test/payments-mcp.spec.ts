import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { connectMcpClient } from '@nestjs/mcp/testing';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PaymentEventsService } from '../src/webhooks/payment-events.service.js';
import { failed, succeeded } from './events.js';

const TEST_API_KEY = 'test-api-key';

describe('payments MCP server', () => {
  let app: INestApplication;
  let client: Client;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();

    const events = app.get(PaymentEventsService);
    events.handle(succeeded('pay_00001', '2026-11-20T10:00:00.000Z'));
    events.handle(succeeded('pay_00002', '2026-11-20T11:00:00.000Z'));
    events.handle(failed('pay_00003', '2026-11-20T12:00:00.000Z'));

    // MCP-клієнт без HTTP-сервера: запити йдуть прямо в обробник /mcp
    client = await connectMcpClient(app);
  });

  afterAll(async () => {
    await client.close();
    await app.close();
  });

  it('lists every tool', async () => {
    const { tools } = await client.listTools();

    expect(tools.map((tool) => tool.name).sort()).toEqual([
      'find_suspicious_customers',
      'flag_payment',
      'get_customer_history',
      'get_payment_stats',
      'list_failed_payments',
      'run_sql',
    ]);
  });

  it('counts failed payments per day', async () => {
    const result = await client.callTool({
      name: 'get_payment_stats',
      arguments: { from: '2026-11-20', to: '2026-11-20' },
    });

    expect(parseText(result).rows).toEqual([
      { key: '2026-11-20', total: 3, failed: 1, failure_rate_percent: 33.3, revenue_uah: 1000 },
    ]);
  });

  it('rejects invalid arguments before the method runs', async () => {
    const result = await client.callTool({
      name: 'get_customer_history',
      arguments: { customerId: "cus_001' OR 1=1" },
    });

    expect(result.isError).toBe(true);
  });

  it('refuses SQL that writes', async () => {
    const result = await client.callTool({
      name: 'run_sql',
      arguments: { query: 'UPDATE payments SET amount = 0 RETURNING id' },
    });

    expect(result.isError).toBe(true);
    expect(await countPaymentsWithAmount(0)).toBe(0);
  });

  it('does not flag a payment when the client cannot ask a human', async () => {
    const call = client.callTool({
      name: 'flag_payment',
      arguments: { paymentId: 'pay_00003', reason: 'Перевірка без підтвердження' },
    });

    await expect(call).rejects.toThrow(/elicitation/);
    expect(await countFlags()).toBe(0);
  });

  describe('over real HTTP', () => {
    let url: URL;

    beforeAll(async () => {
      await app.listen(0, '127.0.0.1');
      const { port } = app.getHttpServer().address();
      url = new URL(`http://127.0.0.1:${port}/mcp`);
    });

    it('rejects requests without the API key', async () => {
      await expect(connectOverHttp(url, 'wrong-key')).rejects.toThrow(/401|Unauthorized/);
    });

    it('flags a payment after a human confirms', async () => {
      const confirmingClient = await connectOverHttp(url, TEST_API_KEY);
      // "Людина" у формі підтвердження одразу каже "так"
      confirmingClient.setRequestHandler('elicitation/create', async () => ({
        action: 'accept',
        content: { confirm: true },
      }));

      const result = await confirmingClient.callTool({
        name: 'flag_payment',
        arguments: { paymentId: 'pay_00003', reason: 'Перевірка з підтвердженням' },
      });
      await confirmingClient.close();

      expect(parseText(result)).toEqual({ paymentId: 'pay_00003', result: 'flagged' });
      expect(await countFlags()).toBe(1);
    });
  });

  async function countPaymentsWithAmount(amount: number): Promise<number> {
    const result = await client.callTool({
      name: 'run_sql',
      arguments: { query: `SELECT count(*) AS n FROM payments WHERE amount = ${amount}` },
    });
    return parseText(result).rows[0].n;
  }

  async function countFlags(): Promise<number> {
    const result = await client.callTool({
      name: 'run_sql',
      arguments: { query: 'SELECT count(*) AS n FROM payment_flags' },
    });
    return parseText(result).rows[0].n;
  }
});

// Інструменти без outputSchema повертають JSON текстом у першому блоці content
function parseText(result: Awaited<ReturnType<Client['callTool']>>) {
  const [block] = result.content as { type: 'text'; text: string }[];
  return JSON.parse(block.text);
}

// Клієнт, який оголошує, що вміє показувати людині форми (elicitation)
async function connectOverHttp(url: URL, apiKey: string): Promise<Client> {
  const client = new Client(
    { name: 'test-client', version: '1.0.0' },
    { capabilities: { elicitation: { form: {} } }, versionNegotiation: { mode: { pin: '2026-07-28' } } },
  );
  const transport = new StreamableHTTPClientTransport(url, {
    requestInit: { headers: { authorization: `Bearer ${apiKey}` } },
  });
  await client.connect(transport);
  return client;
}
