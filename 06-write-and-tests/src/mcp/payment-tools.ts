import { Injectable } from '@nestjs/common';
import { Tool } from '@nestjs/mcp';
import { z } from 'zod';
import { PaymentAnalyticsService } from '../analytics/payment-analytics.service.js';
import { resolvePeriod } from '../analytics/period.js';
import { customerInput, failedPaymentsInput, periodOnlyInput, statsInput } from './schemas.js';

// Усі інструменти лише читають дані - кажемо про це клієнту
const READ_ONLY = { readOnlyHint: true, openWorldHint: false };

@Injectable()
export class PaymentTools {
  constructor(private readonly analytics: PaymentAnalyticsService) {}

  @Tool({
    name: 'get_payment_stats',
    description:
      'Кількість платежів, частка відмов (%) і виручка в гривнях за період, згруповані за днем, ' +
      'способом оплати, кодом відмови або країною картки. Почни з цього інструмента, ' +
      'коли питають "що змінилось" або "чому впали оплати".',
    inputSchema: statsInput,
    annotations: READ_ONLY,
  })
  getStats({ from, to, groupBy }: z.infer<typeof statsInput>) {
    const period = resolvePeriod(from, to);
    return { period, groupBy, rows: this.analytics.getStats(period, groupBy) };
  }

  @Tool({
    name: 'list_failed_payments',
    description: 'Останні невдалі платежі за період, найновіші першими. Можна відфільтрувати за кодом відмови.',
    inputSchema: failedPaymentsInput,
    annotations: READ_ONLY,
  })
  listFailedPayments({ from, to, failureCode, limit }: z.infer<typeof failedPaymentsInput>) {
    const period = resolvePeriod(from, to);
    return { period, payments: this.analytics.listFailedPayments(period, failureCode, limit) };
  }

  @Tool({
    name: 'get_customer_history',
    description: 'Профіль клієнта, його останні 50 платежів, повернення і спори.',
    inputSchema: customerInput,
    annotations: READ_ONLY,
  })
  getCustomerHistory({ customerId }: z.infer<typeof customerInput>) {
    const history = this.analytics.getCustomerHistory(customerId);
    if (!history) {
      return `Клієнта ${customerId} не знайдено`;
    }
    return history;
  }

  @Tool({
    name: 'find_suspicious_customers',
    description:
      'Клієнти з ознаками шахрайства за період: 5+ невдалих спроб за день (перебір карток) ' +
      'і спори на платежі картками чужої країни.',
    inputSchema: periodOnlyInput,
    annotations: READ_ONLY,
  })
  findSuspiciousCustomers({ from, to }: z.infer<typeof periodOnlyInput>) {
    const period = resolvePeriod(from, to);
    return { period, ...this.analytics.findSuspiciousCustomers(period) };
  }
}
