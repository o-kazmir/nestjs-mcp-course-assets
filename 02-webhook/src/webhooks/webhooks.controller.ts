import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  HttpCode,
  Post,
  Req,
  UnauthorizedException,
  type RawBodyRequest,
} from '@nestjs/common';
import type { Request } from 'express';
import { config } from '../config.js';
import { paymentEventSchema } from './payment-event.schema.js';
import { PaymentEventsService } from './payment-events.service.js';
import { isValidSignature } from './signature.js';

@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly events: PaymentEventsService) {}

  @Post('payments')
  @HttpCode(200)
  receive(
    @Req() request: RawBodyRequest<Request>,
    @Headers('x-signature') signature: string | undefined,
    @Body() body: unknown,
  ) {
    if (!isValidSignature(request.rawBody!, signature, config.webhookSecret)) {
      throw new UnauthorizedException('Invalid signature');
    }

    const parsed = paymentEventSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues);
    }

    return { status: this.events.handle(parsed.data) };
  }
}
