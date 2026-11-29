import { existsSync } from 'node:fs';
import { join } from 'node:path';

// dist/config.js -> корінь проєкту. Шлях абсолютний, бо MCP-клієнт
// (Claude Code, Inspector) запускає сервер зі своєї робочої теки.
const projectRoot = join(import.meta.dirname, '..');

const envFile = join(projectRoot, '.env');
if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

export const config = {
  port: Number(process.env.PORT ?? 3333),
  webhookSecret: process.env.WEBHOOK_SECRET ?? '',
  mcpApiKey: process.env.MCP_API_KEY ?? '',
  // Тести підставляють свою базу, щоб не чіпати дані з симулятора
  databasePath: process.env.DATABASE_PATH ?? join(projectRoot, 'data', 'payments.db'),
};
