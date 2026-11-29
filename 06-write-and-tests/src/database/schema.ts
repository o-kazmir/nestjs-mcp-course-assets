// Суми зберігаємо в копійках (INTEGER), час - у ISO 8601 (UTC), щоб рядки
// порівнювались і сортувались як дати.
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS customers (
  id         TEXT PRIMARY KEY,
  email      TEXT NOT NULL,
  country    TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id           TEXT PRIMARY KEY,
  customer_id  TEXT NOT NULL REFERENCES customers(id),
  amount       INTEGER NOT NULL,
  currency     TEXT NOT NULL,
  status       TEXT NOT NULL CHECK (status IN ('succeeded', 'failed')),
  failure_code TEXT,
  method       TEXT NOT NULL,
  card_country TEXT NOT NULL,
  created_at   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS refunds (
  id         TEXT PRIMARY KEY,
  payment_id TEXT NOT NULL REFERENCES payments(id),
  amount     INTEGER NOT NULL,
  reason     TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS disputes (
  id         TEXT PRIMARY KEY,
  payment_id TEXT NOT NULL REFERENCES payments(id),
  reason     TEXT NOT NULL,
  created_at TEXT NOT NULL
);

-- Кожна отримана подія: сирий payload для розбору інцидентів
-- і PRIMARY KEY для ідемпотентності (провайдер може надіслати подію двічі)
CREATE TABLE IF NOT EXISTS webhook_events (
  id          TEXT PRIMARY KEY,
  type        TEXT NOT NULL,
  payload     TEXT NOT NULL,
  received_at TEXT NOT NULL
);

-- Позначки "підозрілий платіж", які ставить агент. Одна на платіж.
CREATE TABLE IF NOT EXISTS payment_flags (
  payment_id TEXT PRIMARY KEY REFERENCES payments(id),
  reason     TEXT NOT NULL,
  flagged_by TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS payments_created_at ON payments(created_at);
CREATE INDEX IF NOT EXISTS payments_customer ON payments(customer_id);
`;
