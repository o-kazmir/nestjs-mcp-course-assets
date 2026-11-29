import { Injectable } from '@nestjs/common';
import { Prompt } from '@nestjs/mcp';
import { z } from 'zod';

const dailyReportArgs = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe('День звіту, YYYY-MM-DD (UTC)'),
});

const investigateArgs = z.object({
  customerId: z.string().regex(/^cus_\d+$/).describe('Ідентифікатор клієнта, напр. cus_077'),
});

// Prompts - готові сценарії, які користувач обирає сам (у Claude Code це /команди).
// Сервер знає свої інструменти найкраще, тож і сценарій роботи з ними пише він.
@Injectable()
export class PaymentPrompts {
  @Prompt({
    name: 'daily-report',
    title: 'Щоденний звіт по платежах',
    description: 'Звіт за день: обсяг, відмови, порівняння з попереднім тижнем, аномалії',
    argsSchema: dailyReportArgs,
  })
  dailyReport({ date }: z.infer<typeof dailyReportArgs>) {
    return [
      `Підготуй звіт по платежах за ${date} (UTC).`,
      '',
      `1. Виклич get_payment_stats з groupBy=day за 7 днів, що закінчуються ${date}, і порівняй цей день із середнім за попередні.`,
      '2. Якщо частка відмов вища за звичайну - розбий день за failure_code і method, щоб знайти причину.',
      '3. Перевір find_suspicious_customers за цей день.',
      '',
      'Формат: 3-5 пунктів із цифрами, далі "Що зробити" - не більше двох дій.',
      'Якщо даних за день немає, так і скажи - не вигадуй.',
    ].join('\n');
  }

  @Prompt({
    name: 'investigate-customer',
    title: 'Розслідувати клієнта',
    description: 'Чи схожа поведінка клієнта на шахрайство, з доказами з даних',
    argsSchema: investigateArgs,
  })
  investigateCustomer({ customerId }: z.infer<typeof investigateArgs>) {
    return [
      `Розберися, чи схожа поведінка клієнта ${customerId} на шахрайство.`,
      '',
      `Виклич get_customer_history для ${customerId}. Зверни увагу на:`,
      '- серії невдалих спроб за короткий час;',
      '- картки країн, що не збігаються з країною клієнта;',
      '- спори (disputes) і повернення.',
      '',
      'Відповідь: висновок (схоже / не схоже / замало даних) і факти, на яких він базується, з id платежів.',
    ].join('\n');
  }
}
