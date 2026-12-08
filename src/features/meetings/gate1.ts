/**
 * Aturan gerbang 1 yang bisa diuji tanpa merender halaman.
 *
 * `docs/05` menetapkan usulan dengan keyakinan di bawah 0,6 tidak boleh
 * disetujui massal. Satu tombol "Setujui & aktifkan" adalah persetujuan massal,
 * jadi usulan keyakinan rendah hanya ikut terkirim setelah dicentang periksa.
 */

/** Ambil dari `docs/05`; jangan turunkan tanpa test dan catatan di `docs/17`. */
export const LOW_CONFIDENCE = 0.6;

export type Gate1Draft = {
  id: string;
  title: string;
  confidence: number;
};

export function isLowConfidence(draft: { confidence: number }): boolean {
  return draft.confidence < LOW_CONFIDENCE;
}

export const LOW_CONFIDENCE_ERROR =
  'Masih ada usulan berkeyakinan rendah yang belum dicentang periksa. Baca kutipannya dulu, lalu centang "sudah saya periksa".';

export type DraftDecision = { ok: true } | { ok: false; error: string };

/**
 * Satu-satunya tempat memutuskan apakah satu usulan boleh disimpan.
 * `confirm` adalah centang "sudah saya periksa" untuk keyakinan rendah.
 */
export function decideDraft(
  draft: Gate1Draft,
  input: { keep: boolean; confirm: boolean }
): DraftDecision {
  if (!input.keep) return { ok: true };
  if (isLowConfidence(draft) && !input.confirm) {
    return {
      ok: false,
      error: `Usulan "${draft.title}" berkeyakinan rendah. Baca kutipannya dulu, lalu centang "sudah saya periksa".`,
    };
  }
  return { ok: true };
}