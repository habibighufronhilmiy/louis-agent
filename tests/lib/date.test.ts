import { describe, expect, it } from 'vitest';
import { addDays, toDateOnly, today } from '@/lib/date';

describe('tanggal lokal', () => {
  it('memakai komponen tanggal lokal, bukan UTC', () => {
    // 1 Januari pukul 00.30 WIB = 31 Desember 17.30 UTC.
    const local = new Date(2027, 0, 1, 0, 30);
    expect(toDateOnly(local)).toBe('2027-01-01');
  });

  it('menambah hari melewati batas bulan', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('today mengembalikan bentuk YYYY-MM-DD', () => {
    expect(today()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('today memakai kalender Asia/Jakarta, bukan zona server', () => {
    expect(today(new Date('2026-12-07T16:59:59Z'))).toBe('2026-12-07');
    expect(today(new Date('2026-12-07T17:00:00Z'))).toBe('2026-12-08');
  });
});
