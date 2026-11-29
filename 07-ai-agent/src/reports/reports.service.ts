import { Injectable } from '@nestjs/common';
import { AiService } from '@nestjs/ai';
import { PaymentTools } from '../mcp/payment-tools.js';

const INSTRUCTIONS = [
  'Ти аналітик платежів інтернет-магазину. Відповідай українською.',
  'Цифри бери лише з інструментів, нічого не вигадуй.',
  'Формат: 3-5 пунктів із цифрами, далі "Що зробити" - не більше двох дій.',
].join('\n');

@Injectable()
export class ReportsService {
  constructor(private readonly ai: AiService) {}

  // Той самий сценарій, що й prompt daily-report, але агент живе в нашому
  // застосунку: модель, ліміти й інструменти обираємо ми, а не MCP-клієнт
  async dailyReport(date: string) {
    const result = await this.ai.generateText({
      instructions: INSTRUCTIONS,
      prompt: `Підготуй звіт по платежах за ${date} (UTC). Порівняй цей день із попередніми шістьма.`,
      tools: [PaymentTools],
      maxSteps: 6,
      label: 'daily-report',
    });

    return {
      report: result.text,
      toolCalls: result.toolCalls.map((call) => call.toolName),
    };
  }
}
