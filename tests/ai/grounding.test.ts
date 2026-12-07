import { describe, expect, it } from 'vitest';
import { isGrounded, keepGrounded } from '@/lib/ai/grounding';
import type { Proposal } from '@/lib/ai/schemas';

const transcript = `Dinda: Rani, tolong kirim revisi copy paling lambat Jumat.
Rani: Baik, saya kirim revisi copy paling lambat Jumat.`;

function proposal(overrides: Partial<Proposal> = {}): Proposal {
  return {
    title: 'Kirim revisi copy',
    owner_name: 'Rani Kusuma',
    due_date: '2026-12-11',
    priority: 3,
    quote: 'Rani, tolong kirim revisi copy paling lambat Jumat.',
    confidence: 0.8,
    ...overrides,
  };
}

describe('isGrounded', () => {
  it('menerima kutipan yang benar-benar ada di transkrip', () => {
    expect(isGrounded('Rani, tolong kirim revisi copy paling lambat Jumat.', transcript)).toBe(true);
    expect(isGrounded('saya kirim revisi copy paling lambat Jumat', transcript)).toBe(true);
  });

  it('menolak parafrase dan kutipan karangan', () => {
    expect(isGrounded('Rani akan mengirim revisi copy hari Jumat.', transcript)).toBe(false);
    expect(isGrounded('Kirim revisi', transcript)).toBe(false);
  });

  it('mengabaikan perbedaan spasi dan huruf besar', () => {
    expect(isGrounded('RANI,   TOLONG kirim revisi copy paling lambat jumat.', transcript)).toBe(true);
  });
});

describe('keepGrounded', () => {
  it('membuang yang tidak berdasar dan yang judulnya duplikat', () => {
    const { kept, rejected } = keepGrounded(
      [
        proposal(),
        proposal({ quote: 'Rani akan mengirim revisi besok.' }),
        proposal({ owner_name: 'Bagas' }),
      ],
      transcript
    );
    expect(kept).toHaveLength(1);
    expect(rejected).toHaveLength(2);
  });
});
