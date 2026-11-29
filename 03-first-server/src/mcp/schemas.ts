import { z } from 'zod';
import { FAILURE_CODES } from '../webhooks/payment-event.schema.js';

// .describe() потрапляє в JSON Schema інструмента: це документація для моделі
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const periodInput = {
  from: date.optional().describe('Початок періоду, YYYY-MM-DD (UTC), включно. За замовчуванням - 6 днів до `to`'),
  to: date.optional().describe('Кінець періоду, YYYY-MM-DD (UTC), включно. За замовчуванням - сьогодні'),
};

export const statsInput = z.object({
  ...periodInput,
  groupBy: z
    .enum(['day', 'method', 'failure_code', 'card_country'])
    .default('day')
    .describe('Як групувати платежі'),
});

export const failedPaymentsInput = z.object({
  ...periodInput,
  failureCode: z.enum(FAILURE_CODES).optional().describe('Лише платежі з цим кодом відмови'),
  limit: z.number().int().min(1).max(50).default(20),
});

export const customerInput = z.object({
  customerId: z.string().regex(/^cus_\d+$/).describe('Ідентифікатор клієнта, напр. cus_042'),
});

export const periodOnlyInput = z.object(periodInput);
