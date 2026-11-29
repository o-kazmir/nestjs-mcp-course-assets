import type { PaymentEvent } from '../src/webhooks/payment-event.schema.js';
import { createRandom, type Random } from './random.js';

const DAYS = 30;
const PAYMENTS_PER_DAY = 70;
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

type Customer = { id: string; email: string; country: string };
type PaymentData = Extract<PaymentEvent, { type: 'payment.succeeded' }>['data'];

export function generateEvents(now: Date): PaymentEvent[] {
  const random = createRandom(42);
  const today = startOfDayUtc(now);
  const customers = createCustomers(random);
  const events: PaymentEvent[] = [];
  const ids = createIdSequence();

  for (let daysAgo = DAYS; daysAgo >= 1; daysAgo--) {
    const day = new Date(today.getTime() - daysAgo * DAY);
    for (let i = 0; i < PAYMENTS_PER_DAY; i++) {
      const at = randomTimeOfDay(random, day);
      const failureRate = isOutage(at, today) ? 0.7 : 0.08;
      events.push(...normalPayment(random, ids, random.pick(customers), at, failureRate));
    }
  }

  events.push(...cardTesting(random, ids, new Date(today.getTime() - 6 * DAY + 3 * HOUR)));
  events.push(...disputedBigPayments(random, ids, customers[76], today));

  return events.sort((a, b) => a.created_at.localeCompare(b.created_at));
}

// Аномалія 1: учора з 11:00 до 14:00 UTC процесор відхиляв більшість платежів
function isOutage(at: Date, today: Date): boolean {
  const yesterday = today.getTime() - DAY;
  return at.getTime() >= yesterday + 11 * HOUR && at.getTime() < yesterday + 14 * HOUR;
}

function normalPayment(
  random: Random,
  ids: IdSequence,
  customer: Customer,
  at: Date,
  failureRate: number,
): PaymentEvent[] {
  const payment = paymentData(random, ids, customer, random.int(150, 3000) * 100);
  const failed = random.chance(failureRate);

  if (failed) {
    const failure_code = failureRate > 0.5 ? 'processor_error' : randomFailureCode(random);
    return [event(ids, 'payment.failed', at, { ...payment, failure_code })];
  }

  const events: PaymentEvent[] = [event(ids, 'payment.succeeded', at, payment)];
  if (random.chance(0.03)) {
    const refundAt = new Date(at.getTime() + random.int(1, 3) * DAY);
    events.push(refund(random, ids, payment, refundAt));
  }
  return events;
}

// Аномалія 2: шість днів тому новий клієнт за 15 хвилин зробив 35 спроб
// по 1 грн з карток різних країн - типова перевірка вкрадених карток
function cardTesting(random: Random, ids: IdSequence, start: Date): PaymentEvent[] {
  const tester: Customer = { id: 'cus_9001', email: 'fast.buyer@mail.test', country: 'UA' };
  const events: PaymentEvent[] = [];

  for (let i = 0; i < 35; i++) {
    const at = new Date(start.getTime() + i * 25_000);
    const payment = {
      ...paymentData(random, ids, tester, 100),
      card_country: random.pick(['US', 'GB', 'BR', 'IN', 'TR', 'MX']),
    };
    if (random.chance(0.9)) {
      const failure_code = random.pick(['card_declined', 'incorrect_cvc'] as const);
      events.push(event(ids, 'payment.failed', at, { ...payment, failure_code }));
    } else {
      events.push(event(ids, 'payment.succeeded', at, payment));
    }
  }
  return events;
}

// Аномалія 3: клієнт з України платить великі суми картками інших країн,
// а через тиждень приходять спори "fraudulent"
function disputedBigPayments(
  random: Random,
  ids: IdSequence,
  customer: Customer,
  today: Date,
): PaymentEvent[] {
  const events: PaymentEvent[] = [];

  for (let i = 0; i < 5; i++) {
    const at = new Date(today.getTime() - (20 - i * 2) * DAY + 22 * HOUR);
    const payment = {
      ...paymentData(random, ids, customer, random.int(12_000, 18_000) * 100),
      card_country: random.pick(['US', 'DE', 'CA']),
    };
    events.push(event(ids, 'payment.succeeded', at, payment));

    if (i < 4) {
      const disputeAt = new Date(at.getTime() + 7 * DAY);
      events.push(
        event(ids, 'dispute.opened', disputeAt, {
          id: ids.next('dp'),
          payment_id: payment.id,
          reason: 'fraudulent',
        }),
      );
    }
  }
  return events;
}

function refund(random: Random, ids: IdSequence, payment: PaymentData, at: Date): PaymentEvent {
  return event(ids, 'refund.created', at, {
    id: ids.next('re'),
    payment_id: payment.id,
    amount: payment.amount,
    reason: random.pick(['requested_by_customer', 'duplicate', 'product_not_received']),
  });
}

function paymentData(random: Random, ids: IdSequence, customer: Customer, amount: number): PaymentData {
  return {
    id: ids.next('pay'),
    customer,
    amount,
    currency: 'UAH',
    method: random.weighted({ card: 6, apple_pay: 3, google_pay: 2 }),
    card_country: customer.country,
  };
}

function randomFailureCode(random: Random) {
  return random.weighted({
    insufficient_funds: 40,
    card_declined: 30,
    incorrect_cvc: 15,
    expired_card: 10,
    processor_error: 5,
  });
}

function event<T extends PaymentEvent['type']>(
  ids: IdSequence,
  type: T,
  at: Date,
  data: Extract<PaymentEvent, { type: T }>['data'],
): PaymentEvent {
  return { id: ids.next('evt'), type, created_at: at.toISOString(), data } as PaymentEvent;
}

function createCustomers(random: Random): Customer[] {
  return Array.from({ length: 120 }, (_, i) => {
    const number = String(i + 1).padStart(3, '0');
    return {
      id: `cus_${number}`,
      email: `customer${number}@mail.test`,
      country: random.weighted({ UA: 80, PL: 10, DE: 6, US: 4 }),
    };
  });
}

// Більшість покупок удень: 06:00-21:00 UTC
function randomTimeOfDay(random: Random, day: Date): Date {
  const minutes = random.int(6 * 60, 21 * 60 - 1);
  return new Date(day.getTime() + minutes * 60_000 + random.int(0, 59) * 1000);
}

function startOfDayUtc(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

type IdSequence = ReturnType<typeof createIdSequence>;

function createIdSequence() {
  const counters: Record<string, number> = {};
  return {
    next(prefix: string): string {
      counters[prefix] = (counters[prefix] ?? 0) + 1;
      return `${prefix}_${String(counters[prefix]).padStart(5, '0')}`;
    },
  };
}
