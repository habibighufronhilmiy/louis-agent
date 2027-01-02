import { describe, expect, it } from 'vitest';
import { fallbackSummary } from '@/features/meetings/summary';

describe('fallbackSummary', () => {
  it('uses the opening sentences and marks the fallback', () => {
    const summary = fallbackSummary(
      '  Rapat membahas peluncuran.   Rani kirim laporan Jumat. Budi siapkan demo.   '
    );
    expect(summary).toBe(
      'Ringkasan otomatis (tanpa model): Rapat membahas peluncuran. Rani kirim laporan Jumat. Budi siapkan demo.'
    );
  });

  it('handles text without sentence punctuation, empty input, and long text', () => {
    expect(fallbackSummary('tanpa titik sama sekali')).toBe(
      'Ringkasan otomatis (tanpa model): tanpa titik sama sekali'
    );
    expect(fallbackSummary('   ')).toBe('');
    const long = fallbackSummary('a'.repeat(2_000));
    expect(long.length).toBeLessThanOrEqual(2_000);
    expect(long.startsWith('Ringkasan otomatis (tanpa model): ')).toBe(true);
  });
});
