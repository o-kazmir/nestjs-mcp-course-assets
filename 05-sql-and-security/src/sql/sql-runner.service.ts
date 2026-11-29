import { Worker } from 'node:worker_threads';
import { Injectable } from '@nestjs/common';
import { config } from '../config.js';

const MAX_ROWS = 200;
const TIMEOUT_MS = 2_000;

export type SqlResult = { rows: unknown[]; truncated: boolean } | { error: string };

@Injectable()
export class SqlRunnerService {
  run(query: string): Promise<SqlResult> {
    // Рівень 1: один запит, без "; DROP ..." у хвості
    if (hasSeveralStatements(query)) {
      return Promise.resolve({ error: 'Лише один SQL-запит за раз' });
    }

    return new Promise((resolve) => {
      const worker = new Worker(new URL('./sql-worker.js', import.meta.url), {
        workerData: { databasePath: config.databasePath, query, maxRows: MAX_ROWS },
      });

      // Рівень 4: запит, що рахує довше за TIMEOUT_MS, зупиняємо разом із потоком
      const timer = setTimeout(() => {
        void worker.terminate();
        resolve({ error: `Запит виконувався довше ${TIMEOUT_MS} мс і був зупинений` });
      }, TIMEOUT_MS);

      worker.once('message', (result: SqlResult) => {
        clearTimeout(timer);
        resolve(result);
      });

      worker.once('error', (error) => {
        clearTimeout(timer);
        resolve({ error: error.message });
      });
    });
  }
}

// Груба перевірка, але й не основний захист: основний - read-only з'єднання
function hasSeveralStatements(query: string): boolean {
  return query.trim().replace(/;\s*$/, '').includes(';');
}
