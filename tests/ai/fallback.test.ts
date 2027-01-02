import { describe, expect, it } from 'vitest';
import { extractFallback, parseDueDate, splitSentences } from '@/lib/ai/fallback';
import type { Person } from '@/lib/types';

const people: Person[] = [
  { id: 'p_dinda', name: 'Dinda Pratiwi', email: 'dinda@test', managerId: null, role: 'pm', active: true },
  { id: 'p_rani', name: 'Rani Kusuma', email: 'rani@test', managerId: 'p_dinda', role: 'member', active: true },
  { id: 'p_bagas', name: 'Bagas Nugroho', email: 'bagas@test', managerId: 'p_dinda', role: 'member', active: true },
  { id: 'p_sinta', name: 'Sinta Maharani', email: 'sinta@test', managerId: 'p_dinda', role: 'member', active: true },
];

const transcript = `Dinda: Sinta, tolong konfirmasi jadwal shooting ke vendor besok ya.
Bagas: Saya siapkan sisanya minggu depan, tapi butuh konfirmasi jadwal shooting dulu.
Dinda: Rani, invoice klien Nusa tolong di-update sebelum akhir bulan.
Dinda: Apakah copy landing page sudah siap?`;

const today = new Date(2026, 11, 7);

describe('parseDueDate', () => {
  it('mengenali hari, tanggal, dan frasa relatif', () => {
    expect(parseDueDate('paling lambat Jumat', today)).toBe('2026-12-11');
    expect(parseDueDate('besok pagi', today)).toBe('2026-12-08');
    expect(parseDueDate('minggu depan', today)).toBe('2026-12-14');
    expect(parseDueDate('sebelum akhir bulan', today)).toBe('2026-12-31');
    expect(parseDueDate('tanggal 20 Desember', today)).toBe('2026-12-20');
    expect(parseDueDate('tanpa tenggat', today)).toBeNull();
  });
});

describe('extractFallback', () => {
  it('mengambil komitmen, bukan pertanyaan', () => {
    const proposals = extractFallback(transcript, people, today);
    expect(proposals).toHaveLength(3);
    expect(proposals.some((p) => p.quote.includes('Apakah'))).toBe(false);
  });

  it('mencocokkan pemilik dari nama yang disebut', () => {
    const proposals = extractFallback(transcript, people, today);
    expect(proposals.map((p) => p.owner_name)).toEqual([
      'Sinta Maharani',
      'Bagas Nugroho',
      'Rani Kusuma',
    ]);
  });

  it('memberi keyakinan rendah karena hasilnya deterministik', () => {
    for (const proposal of extractFallback(transcript, people, today)) {
      expect(proposal.confidence).toBeLessThanOrEqual(0.7);
      expect(proposal.confidence).toBeGreaterThan(0);
    }
  });

  it('memecah percakapan menjadi kalimat utuh', () => {
    expect(splitSentences('A: satu. B: dua?\nC: tiga')).toEqual(['A: satu.', 'B: dua?', 'C: tiga']);
  });
});
