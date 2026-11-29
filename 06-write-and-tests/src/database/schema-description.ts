import { SCHEMA } from './schema.js';

// Те, чого не видно з DDL: одиниці, формати, значення полів.
// Без цього модель рахує копійки як гривні і плутає часові пояси.
const NOTES = `
Примітки:
- amount у payments і refunds - у копійках (INTEGER). Гривні = amount / 100.0.
- Увесь час (created_at, received_at) - ISO 8601 в UTC, напр. 2026-11-28T13:49:02.000Z.
  День платежу: substr(created_at, 1, 10).
- payments.status: 'succeeded' або 'failed'. failure_code заповнений лише для 'failed':
  insufficient_funds, card_declined, expired_card, incorrect_cvc, processor_error.
- payments.method: card, apple_pay, google_pay.
- card_country - країна, що випустила картку; customers.country - країна клієнта.
- webhook_events.payload - сирий JSON події від провайдера.
`;

export const SCHEMA_DESCRIPTION = `${SCHEMA.trim()}\n${NOTES}`;
