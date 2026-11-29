// Платіжний провайдер "на мінімалках": шле підписані вебхуки за останні 30 днів.
// Запускайте, коли сервер уже працює (make start в іншому терміналі).
import { join } from 'node:path';
import type { PaymentEvent } from '../src/webhooks/payment-event.schema.js';
import { signPayload } from '../src/webhooks/signature.js';
import { generateEvents } from './generate-events.js';

process.loadEnvFile(join(import.meta.dirname, '..', '.env'));

const url = `http://localhost:${process.env.PORT ?? 3333}/webhooks/payments`;
const secret = process.env.WEBHOOK_SECRET ?? '';

await waitForServer();

const events = generateEvents(new Date());
// Провайдери іноді доставляють подію повторно - перевіримо ідемпотентність
const retries = events.filter((_, index) => index % 100 === 0);

const counts: Record<string, number> = {};
for (const event of [...events, ...retries]) {
  const status = await send(event);
  counts[status] = (counts[status] ?? 0) + 1;
}

console.log(`Надіслано подій: ${events.length + retries.length}`);
console.table(counts);

async function send(event: PaymentEvent): Promise<string> {
  const body = JSON.stringify(event);
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-signature': signPayload(body, secret) },
    body,
  });
  if (!response.ok) {
    return `HTTP ${response.status}`;
  }
  const result = (await response.json()) as { status: string };
  return result.status;
}

// Сервер міг щойно стартувати (make data запускає його поруч) - чекаємо до 15 с
async function waitForServer() {
  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      await fetch(url, { method: 'HEAD' });
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  throw new Error(`Сервер не відповідає на ${url}. Запустіть make start в іншому терміналі.`);
}
