/** Tanggal lokal (YYYY-MM-DD). Jangan pakai toISOString: WIB bisa mundur sehari. */
export function toDateOnly(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const JAKARTA_DATE = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function toDateOnlyInJakarta(date: Date): string {
  const parts = JAKARTA_DATE.formatToParts(date);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;
  return `${year}-${month}-${day}`;
}

export function today(now = new Date()): string {
  return toDateOnlyInJakarta(now);
}

export function addDays(dateOnly: string, days: number): string {
  const d = new Date(`${dateOnly}T12:00:00`);
  d.setDate(d.getDate() + days);
  return toDateOnly(d);
}
