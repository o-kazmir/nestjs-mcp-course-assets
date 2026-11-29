import type { PaymentEvent } from '../src/webhooks/payment-event.schema.js';

const customer = { id: 'cus_001', email: 'customer001@mail.test', country: 'UA' };

export function succeeded(id: string, createdAt: string): PaymentEvent {
  return {
    id: `evt_${id}`,
    type: 'payment.succeeded',
    created_at: createdAt,
    data: { id, customer, amount: 50_000, currency: 'UAH', method: 'card', card_country: 'UA' },
  };
}

export function failed(id: string, createdAt: string): PaymentEvent {
  return {
    id: `evt_${id}`,
    type: 'payment.failed',
    created_at: createdAt,
    data: {
      id,
      customer,
      amount: 50_000,
      currency: 'UAH',
      method: 'card',
      card_country: 'UA',
      failure_code: 'processor_error',
    },
  };
}
