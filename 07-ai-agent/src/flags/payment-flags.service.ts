import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';

export type FlagResult = 'flagged' | 'already_flagged' | 'payment_not_found';

@Injectable()
export class PaymentFlagsService {
  constructor(private readonly database: DatabaseService) {}

  paymentExists(paymentId: string): boolean {
    return Boolean(this.database.db.prepare('SELECT 1 FROM payments WHERE id = ?').get(paymentId));
  }

  // Повторний виклик з тим самим id нічого не змінює: агент може повторити дію безпечно
  flag(paymentId: string, reason: string, flaggedBy: string): FlagResult {
    if (!this.paymentExists(paymentId)) {
      return 'payment_not_found';
    }
    const result = this.database.db
      .prepare(
        `INSERT OR IGNORE INTO payment_flags (payment_id, reason, flagged_by, created_at)
         VALUES (?, ?, ?, ?)`,
      )
      .run(paymentId, reason, flaggedBy, new Date().toISOString());
    return result.changes === 1 ? 'flagged' : 'already_flagged';
  }
}
