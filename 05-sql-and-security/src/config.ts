import { join } from 'node:path';

// dist/config.js -> корінь проєкту. Шлях абсолютний, бо MCP-клієнт
// (Claude Code, Inspector) запускає сервер зі своєї робочої теки.
const projectRoot = join(import.meta.dirname, '..');

process.loadEnvFile(join(projectRoot, '.env'));

export const config = {
  port: Number(process.env.PORT ?? 3333),
  webhookSecret: process.env.WEBHOOK_SECRET ?? '',
  mcpApiKey: process.env.MCP_API_KEY ?? '',
  databasePath: join(projectRoot, 'data', 'payments.db'),
};
