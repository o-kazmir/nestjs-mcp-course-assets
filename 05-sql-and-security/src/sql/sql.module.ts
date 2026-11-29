import { Module } from '@nestjs/common';
import { SqlRunnerService } from './sql-runner.service.js';

@Module({
  providers: [SqlRunnerService],
  exports: [SqlRunnerService],
})
export class SqlModule {}
