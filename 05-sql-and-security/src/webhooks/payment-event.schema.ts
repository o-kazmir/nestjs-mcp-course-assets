import { z } from 'zod';

export const FAILURE_CODES = [
  'insufficient_funds',
  'card_declined',
  'expired_card',
  'incorrect_cvc',
  'processor_error',
] as const;

const customer = z.object({
  id: z.string(),
  email: z.string(),
  country: z.string().length(2),
});

const payment = z.object({
  id: z.string(),
  customer,
  amount: z.number().int().positive(),
  currency: z.string().length(3),
  method: z.enum(['card', 'apple_pay', 'google_pay']),
  card_country: z.string().length(2),
});

const refund = z.object({
  id: z.string(),
  payment_id: z.string(),
  amount: z.number().int().positive(),
  reason: z.string(),
});

const dispute = z.object({
  id: z.string(),
  payment_id: z.string(),
  reason: z.string(),
});

const event = z.object({
  id: z.string(),
  created_at: z.iso.datetime(),
});

export const paymentEventSchema = z.discriminatedUnion('type', [
  event.extend({ type: z.literal('payment.succeeded'), data: payment }),
  event.extend({
    type: z.literal('payment.failed'),
    data: payment.extend({ failure_code: z.enum(FAILURE_CODES) }),
  }),
  event.extend({ type: z.literal('refund.created'), data: refund }),
  event.extend({ type: z.literal('dispute.opened'), data: dispute }),
]);

export type PaymentEvent = z.infer<typeof paymentEventSchema>;
