import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';
import type { PaymentEvent } from './payment-event.schema.js';

export type HandleResult = 'processed' | 'duplicate';

@Injectable()
export class PaymentEventsService {
  constructor(private readonly database: DatabaseService) {}

  // Запис події і її наслідків - одна транзакція: або все, або нічого
  handle(event: PaymentEvent): HandleResult {
    const run = this.database.db.transaction(() => {
      if (!this.saveEvent(event)) {
        return 'duplicate';
      }
      this.apply(event);
      return 'processed';
    });
    return run();
  }

  // INSERT OR IGNORE нічого не вставляє, якщо подія з таким id вже є
  private saveEvent(event: PaymentEvent): boolean {
    const result = this.database.db
      .prepare(
        `INSERT OR IGNORE INTO webhook_events (id, type, payload, received_at)
         VALUES (?, ?, ?, ?)`,
      )
      .run(event.id, event.type, JSON.stringify(event), new Date().toISOString());
    return result.changes === 1;
  }

  private apply(event: PaymentEvent) {
    switch (event.type) {
      case 'payment.succeeded':
        return this.savePayment(event.data, 'succeeded', null, event.created_at);
      case 'payment.failed':
        return this.savePayment(event.data, 'failed', event.data.failure_code, event.created_at);
      case 'refund.created':
        return this.saveRefund(event.data, event.created_at);
      case 'dispute.opened':
        return this.saveDispute(event.data, event.created_at);
    }
  }

  private savePayment(
    payment: PaymentData,
    status: 'succeeded' | 'failed',
    failureCode: string | null,
    createdAt: string,
  ) {
    this.saveCustomer(payment.customer, createdAt);
    this.database.db
      .prepare(
        `INSERT INTO payments
           (id, customer_id, amount, currency, status, failure_code, method, card_country, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        payment.id,
        payment.customer.id,
        payment.amount,
        payment.currency,
        status,
        failureCode,
        payment.method,
        payment.card_country,
        createdAt,
      );
  }

  private saveCustomer(customer: PaymentData['customer'], seenAt: string) {
    this.database.db
      .prepare(
        `INSERT OR IGNORE INTO customers (id, email, country, created_at)
         VALUES (?, ?, ?, ?)`,
      )
      .run(customer.id, customer.email, customer.country, seenAt);
  }

  private saveRefund(refund: RefundData, createdAt: string) {
    this.database.db
      .prepare(
        `INSERT INTO refunds (id, payment_id, amount, reason, created_at)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(refund.id, refund.payment_id, refund.amount, refund.reason, createdAt);
  }

  private saveDispute(dispute: DisputeData, createdAt: string) {
    this.database.db
      .prepare(
        `INSERT INTO disputes (id, payment_id, reason, created_at)
         VALUES (?, ?, ?, ?)`,
      )
      .run(dispute.id, dispute.payment_id, dispute.reason, createdAt);
  }
}

type PaymentData = Extract<PaymentEvent, { type: 'payment.succeeded' }>['data'];
type RefundData = Extract<PaymentEvent, { type: 'refund.created' }>['data'];
type DisputeData = Extract<PaymentEvent, { type: 'dispute.opened' }>['data'];
