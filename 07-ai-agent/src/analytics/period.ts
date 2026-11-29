// Період - це дати YYYY-MM-DD (UTC) включно з обох боків.
// Без дат беремо останні 7 днів, щоб інструмент ніколи не сканував усе.
export type Period = { from: string; to: string };

const DAY = 24 * 60 * 60 * 1000;

export function resolvePeriod(from?: string, to?: string): Period {
  const end = to ?? toDate(new Date());
  const start = from ?? toDate(new Date(Date.parse(end) - 6 * DAY));
  return { from: start, to: end };
}

// created_at зберігається як ISO-рядок, тому "до кінця дня to" = "менше за наступний день"
export function periodParams(period: Period) {
  return {
    from: period.from,
    toExclusive: toDate(new Date(Date.parse(period.to) + DAY)),
  };
}

function toDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}
