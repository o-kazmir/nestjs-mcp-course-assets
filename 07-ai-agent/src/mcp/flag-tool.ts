import { Injectable } from '@nestjs/common';
import { Tool, type McpContext } from '@nestjs/mcp';
import { acceptedContent, inputRequired, inputResponse } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { PaymentFlagsService } from '../flags/payment-flags.service.js';

const flagInput = z.object({
  paymentId: z.string().regex(/^pay_\d+$/).describe('Платіж, який треба позначити, напр. pay_00042'),
  reason: z.string().min(10).max(500).describe('Чому платіж підозрілий: факти з даних'),
});

// Що клієнт покаже людині у формі підтвердження
const confirmation = z.object({
  confirm: z.boolean().describe('Позначити платіж як підозрілий?'),
});

@Injectable()
export class FlagTool {
  constructor(private readonly flags: PaymentFlagsService) {}

  @Tool({
    name: 'flag_payment',
    description:
      'Позначає платіж як підозрілий (його перевірить антифрод-команда). ' +
      'Перед записом сервер попросить людину підтвердити дію.',
    inputSchema: flagInput,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  })
  flagPayment({ paymentId, reason }: z.infer<typeof flagInput>, ctx: McpContext) {
    if (!this.flags.paymentExists(paymentId)) {
      return `Платіж ${paymentId} не знайдено`;
    }

    const responses = ctx.server.mcpReq.inputResponses;

    // Перший виклик: відповіді ще немає - просимо клієнт спитати людину.
    // Клієнт покаже форму і повторить виклик, додавши відповідь.
    if (inputResponse(responses, 'confirm').kind === 'missing') {
      return askForConfirmation(paymentId, reason);
    }

    // Відмова, скасування чи "confirm: false" - нічого не пишемо
    const answer = acceptedContent(responses, 'confirm', confirmation);
    if (answer?.confirm !== true) {
      return `Людина не підтвердила позначку для ${paymentId}. Нічого не змінено.`;
    }

    const result = this.flags.flag(paymentId, reason, ctx.transport);
    return { paymentId, result };
  }
}

function askForConfirmation(paymentId: string, reason: string) {
  return inputRequired({
    inputRequests: {
      confirm: inputRequired.elicit({
        message: `Позначити ${paymentId} як підозрілий?\nПричина: ${reason}`,
        requestedSchema: confirmation,
      }),
    },
  });
}
