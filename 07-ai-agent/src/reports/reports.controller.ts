import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { ApiKeyGuard } from '../auth/api-key.guard.js';
import { ReportsService } from './reports.service.js';

const dailyReportBody = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

@Controller('reports')
@UseGuards(ApiKeyGuard)
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Post('daily')
  daily(@Body() body: unknown) {
    const { date } = dailyReportBody.parse(body);
    return this.reports.dailyReport(date);
  }
}
