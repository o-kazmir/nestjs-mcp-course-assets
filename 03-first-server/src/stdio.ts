// MCP по stdio: клієнт (Claude Code, Inspector) сам запускає цей процес
// і спілкується з ним через stdin/stdout. HTTP-сервер тут не потрібен.
import { NestFactory } from '@nestjs/core';
import { McpStdioLogger, McpStdioServer } from '@nestjs/mcp';
import { AppModule } from './app.module.js';

// stdout - канал протоколу, тому логи йдуть у stderr
const app = await NestFactory.createApplicationContext(AppModule, {
  logger: new McpStdioLogger(),
});

await app.get(McpStdioServer).listen();
await app.close();
