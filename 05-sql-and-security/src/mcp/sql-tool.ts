import { Injectable } from '@nestjs/common';
import { Tool } from '@nestjs/mcp';
import { z } from 'zod';
import { SCHEMA_DESCRIPTION } from '../database/schema-description.js';
import { SqlRunnerService } from '../sql/sql-runner.service.js';

const sqlInput = z.object({
  query: z.string().max(4_000).describe('Один SELECT або WITH ... SELECT для SQLite'),
});

@Injectable()
export class SqlTool {
  constructor(private readonly sql: SqlRunnerService) {}

  @Tool({
    name: 'run_sql',
    description:
      'Довільний SELECT до бази платежів (SQLite, лише читання, до 200 рядків, до 2 секунд). ' +
      'Використовуй, лише коли інших інструментів не вистачає.\n\n' +
      SCHEMA_DESCRIPTION,
    inputSchema: sqlInput,
    annotations: { readOnlyHint: true, openWorldHint: false },
  })
  async runSql({ query }: z.infer<typeof sqlInput>) {
    const result = await this.sql.run(query);
    if ('error' in result) {
      // isError: модель бачить помилку і може виправити запит сама
      return { isError: true, content: [{ type: 'text' as const, text: result.error }] };
    }
    return result;
  }
}
