import { Injectable, NotFoundException } from '@nestjs/common';
import { Resource, ResourceTemplate } from '@nestjs/mcp';
import { PaymentAnalyticsService } from '../analytics/payment-analytics.service.js';
import { SCHEMA_DESCRIPTION } from '../database/schema-description.js';

// Resources - дані, які клієнт (або користувач) додає в контекст сам.
// Tools викликає модель, resources обирає застосунок.
@Injectable()
export class PaymentResources {
  constructor(private readonly analytics: PaymentAnalyticsService) {}

  @Resource({
    uri: 'payments://schema',
    name: 'schema',
    title: 'Схема бази платежів',
    description: 'Таблиці, колонки та одиниці виміру бази платежів',
    mimeType: 'text/plain',
  })
  schema() {
    return SCHEMA_DESCRIPTION;
  }

  @ResourceTemplate({
    uriTemplate: 'payments://payment/{id}',
    name: 'payment',
    title: 'Платіж',
    description: 'Один платіж разом із клієнтом, поверненнями і спорами',
    mimeType: 'application/json',
  })
  payment({ id }: { id: string }) {
    const payment = this.analytics.getPayment(id);
    if (!payment) {
      throw new NotFoundException(`Платіж ${id} не знайдено`);
    }
    return payment;
  }
}
