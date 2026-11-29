import { Module } from '@nestjs/common';
import { PaymentFlagsService } from './payment-flags.service.js';

@Module({
  providers: [PaymentFlagsService],
  exports: [PaymentFlagsService],
})
export class FlagsModule {}
