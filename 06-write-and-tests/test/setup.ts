import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Виконується перед кожним файлом тестів: у кожного файлу своя порожня база,
// тож тести не залежать від симулятора і не заважають одне одному
process.env.DATABASE_PATH = join(tmpdir(), `payments-mcp-test-${randomUUID()}.db`);
process.env.MCP_API_KEY = 'test-api-key';
