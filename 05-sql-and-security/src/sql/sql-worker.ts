// Запит виконується в окремому потоці: better-sqlite3 синхронний,
// і важкий SELECT інакше заблокував би весь сервер. Потік можна просто вбити.
import { parentPort, workerData } from 'node:worker_threads';
import Database from 'better-sqlite3';

type Job = { databasePath: string; query: string; maxRows: number };

const { databasePath, query, maxRows } = workerData as Job;

// Рівень 3: з'єднання лише для читання - навіть якщо запит якось
// пройде перевірки, записати він нічого не зможе
const db = new Database(databasePath, { readonly: true, fileMustExist: true });
db.pragma('query_only = ON');

try {
  const statement = db.prepare(query);

  // Рівень 2: SQLite сам каже, чи повертає запит рядки.
  // INSERT, UPDATE, ATTACH, PRAGMA з присвоєнням - не "reader"
  if (!statement.reader) {
    throw new Error('Дозволені лише запити, що читають дані (SELECT / WITH)');
  }

  // Рівень 4: беремо не більше maxRows + 1 рядків, щоб знати, чи обрізали
  const rows: unknown[] = [];
  for (const row of statement.iterate()) {
    rows.push(row);
    if (rows.length > maxRows) {
      break;
    }
  }

  parentPort!.postMessage({
    rows: rows.slice(0, maxRows),
    truncated: rows.length > maxRows,
  });
} catch (error) {
  parentPort!.postMessage({ error: (error as Error).message });
} finally {
  db.close();
}
