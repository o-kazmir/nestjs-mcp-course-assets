import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';
import { periodParams, type Period } from './period.js';

export type GroupBy = 'day' | 'method' | 'failure_code' | 'card_country';

// Вираз для GROUP BY береться лише з цього словника, а не з вхідних даних:
// назву колонки не можна передати параметром, а підставляти рядок від моделі не можна
const GROUP_EXPRESSIONS: Record<GroupBy, string> = {
  day: 'substr(created_at, 1, 10)',
  method: 'method',
  failure_code: "coalesce(failure_code, 'none')",
  card_country: 'card_country',
};

@Injectable()
export class PaymentAnalyticsService {
  constructor(private readonly database: DatabaseService) {}

  getStats(period: Period, groupBy: GroupBy) {
    const group = GROUP_EXPRESSIONS[groupBy];
    return this.database.db
      .prepare(
        `SELECT ${group} AS key,
                count(*) AS total,
                sum(status = 'failed') AS failed,
                round(100.0 * sum(status = 'failed') / count(*), 1) AS failure_rate_percent,
                sum(CASE WHEN status = 'succeeded' THEN amount ELSE 0 END) / 100.0 AS revenue_uah
           FROM payments
          WHERE created_at >= :from AND created_at < :toExclusive
          GROUP BY key
          ORDER BY key`,
      )
      .all(periodParams(period));
  }

  listFailedPayments(period: Period, failureCode: string | undefined, limit: number) {
    return this.database.db
      .prepare(
        `SELECT id, customer_id, amount / 100.0 AS amount_uah, failure_code,
                method, card_country, created_at
           FROM payments
          WHERE status = 'failed'
            AND created_at >= :from AND created_at < :toExclusive
            AND (:failureCode IS NULL OR failure_code = :failureCode)
          ORDER BY created_at DESC
          LIMIT :limit`,
      )
      .all({ ...periodParams(period), failureCode: failureCode ?? null, limit });
  }

  getCustomerHistory(customerId: string) {
    const customer = this.database.db
      .prepare('SELECT id, email, country, created_at FROM customers WHERE id = ?')
      .get(customerId);
    if (!customer) {
      return null;
    }

    return {
      customer,
      payments: this.customerPayments(customerId),
      refunds: this.customerRefunds(customerId),
      disputes: this.customerDisputes(customerId),
    };
  }

  getPayment(paymentId: string) {
    const payment = this.database.db
      .prepare(
        `SELECT p.id, p.customer_id, c.email AS customer_email, c.country AS customer_country,
                p.amount / 100.0 AS amount_uah, p.currency, p.status, p.failure_code,
                p.method, p.card_country, p.created_at
           FROM payments p JOIN customers c ON c.id = p.customer_id
          WHERE p.id = ?`,
      )
      .get(paymentId);
    if (!payment) {
      return null;
    }

    return {
      payment,
      refunds: this.database.db
        .prepare('SELECT id, amount / 100.0 AS amount_uah, reason, created_at FROM refunds WHERE payment_id = ?')
        .all(paymentId),
      disputes: this.database.db
        .prepare('SELECT id, reason, created_at FROM disputes WHERE payment_id = ?')
        .all(paymentId),
    };
  }

  // Два прості сигнали замість "розумного" антифроду: їх легко пояснити й перевірити
  findSuspiciousCustomers(period: Period) {
    return {
      manyFailedAttempts: this.customersWithManyFailures(period),
      foreignCardsWithDisputes: this.customersWithForeignCardDisputes(period),
    };
  }

  private customerPayments(customerId: string) {
    return this.database.db
      .prepare(
        `SELECT id, amount / 100.0 AS amount_uah, status, failure_code, card_country, created_at
           FROM payments WHERE customer_id = ? ORDER BY created_at DESC LIMIT 50`,
      )
      .all(customerId);
  }

  private customerRefunds(customerId: string) {
    return this.database.db
      .prepare(
        `SELECT r.id, r.payment_id, r.amount / 100.0 AS amount_uah, r.reason, r.created_at
           FROM refunds r JOIN payments p ON p.id = r.payment_id
          WHERE p.customer_id = ?`,
      )
      .all(customerId);
  }

  private customerDisputes(customerId: string) {
    return this.database.db
      .prepare(
        `SELECT d.id, d.payment_id, d.reason, d.created_at
           FROM disputes d JOIN payments p ON p.id = d.payment_id
          WHERE p.customer_id = ?`,
      )
      .all(customerId);
  }

  // Багато невдалих спроб за один день - схоже на перебір карток
  private customersWithManyFailures(period: Period) {
    return this.database.db
      .prepare(
        `SELECT customer_id, substr(created_at, 1, 10) AS day,
                count(*) AS failed_attempts,
                count(DISTINCT card_country) AS card_countries
           FROM payments
          WHERE status = 'failed'
            AND created_at >= :from AND created_at < :toExclusive
          GROUP BY customer_id, day
         HAVING failed_attempts >= 5
          ORDER BY failed_attempts DESC`,
      )
      .all(periodParams(period));
  }

  // Картка іншої країни, ніж у клієнта, і спір на цей платіж
  private customersWithForeignCardDisputes(period: Period) {
    return this.database.db
      .prepare(
        `SELECT p.customer_id, c.country AS customer_country,
                count(DISTINCT p.id) AS disputed_payments,
                sum(p.amount) / 100.0 AS disputed_amount_uah
           FROM payments p
           JOIN customers c ON c.id = p.customer_id
           JOIN disputes d ON d.payment_id = p.id
          WHERE p.card_country <> c.country
            AND p.created_at >= :from AND p.created_at < :toExclusive
          GROUP BY p.customer_id
          ORDER BY disputed_amount_uah DESC`,
      )
      .all(periodParams(period));
  }
}
