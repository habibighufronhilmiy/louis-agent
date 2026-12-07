/** Tanggal lokal (YYYY-MM-DD). Jangan pakai toISOString: WIB bisa mundur sehari. */
export function toDateOnly(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function today(): string {
  return toDateOnly(new Date());
}

export function addDays(dateOnly: string, days: number): string {
  const d = new Date(`${dateOnly}T12:00:00`);
  d.setDate(d.getDate() + days);
  return toDateOnly(d);
}
