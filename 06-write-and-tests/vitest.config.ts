import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.spec.ts'],
    // Окрема порожня база на кожен запуск: тести не залежать від симулятора
    env: {
      DATABASE_PATH: join(tmpdir(), `payments-mcp-test-${Date.now()}.db`),
      MCP_API_KEY: 'test-api-key',
    },
  },
});
