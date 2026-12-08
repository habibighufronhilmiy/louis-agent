import { describe, expect, it } from 'vitest';
import { decideDraft, isLowConfidence, LOW_CONFIDENCE } from '@/features/meetings/gate1';

const draft = (id: string, confidence = 0.9) => ({ id, title: `Tugas ${id}`, confidence });

describe('gerbang 1 dan keyakinan rendah', () => {
  it('memakai ambang 0,6 sesuai docs/05', () => {
    expect(LOW_CONFIDENCE).toBe(0.6);
    expect(isLowConfidence({ confidence: 0.59 })).toBe(true);
    expect(isLowConfidence({ confidence: 0.6 })).toBe(false);
  });

  it('menolak menyimpan usulan keyakinan rendah tanpa centang periksa', () => {
    const result = decideDraft(draft('a', 0.4), { keep: true, confirm: false });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain('Tugas a');
      expect(result.error).toContain('periksa');
    }
  });

  it('mengizinkan buang tanpa centang periksa', () => {
    expect(decideDraft(draft('a', 0.4), { keep: false, confirm: false })).toEqual({ ok: true });
  });

  it('mengizinkan usulan keyakinan tinggi tanpa centang periksa', () => {
    expect(decideDraft(draft('a', 0.85), { keep: true, confirm: false })).toEqual({ ok: true });
    expect(decideDraft(draft('a', 0.6), { keep: true, confirm: false })).toEqual({ ok: true });
  });

  it('mengizinkan usulan keyakinan rendah yang sudah dicentang', () => {
    expect(decideDraft(draft('a', 0.4), { keep: true, confirm: true })).toEqual({ ok: true });
  });
});