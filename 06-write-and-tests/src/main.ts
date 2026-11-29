import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { config } from './config.js';

// rawBody: підпис вебхука рахується від сирих байтів, а не від розпарсеного JSON
const app = await NestFactory.create(AppModule, { rawBody: true });
await app.listen(config.port);
