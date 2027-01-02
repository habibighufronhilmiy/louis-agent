export type NoticeTone = 'ok' | 'warn' | 'error';

export type Notice = { tone: NoticeTone; message: string };

/**
 * Parameter hasil keputusan gerbang 2 di URL `/approvals`. Dipisah dari hasil
 * service supaya halaman tetap tipis dan pesannya bisa diuji tanpa server.
 */
export type ApprovalResultParams = {
  err?: string;
  sent?: string;
  queued?: string;
  failed?: string;
  reason?: string;
  rejected?: string;
  stale?: string;
  updated?: string;
  invalid?: string;
  done?: string;
};

/**
 * Satu banner mewakili satu hasil. Galat eksplisit, kegagalan kirim, dan input
 * kosong diperiksa lebih dulu, karena pengguna harus tahu tidak ada yang keluar.
 */
export function approvalNotice(params: ApprovalResultParams): Notice | null {
  if (params.err?.trim()) {
    return {
      tone: 'error',
      message: params.err.trim(),
    };
  }

  if (params.invalid !== undefined) {
    const reason = params.reason?.trim() || 'isian tidak lengkap';
    return {
      tone: 'error',
      message: `Tidak ada yang dikirim: ${reason}. Usulan masih menunggu.`,
    };
  }

  if (params.failed !== undefined) {
    const reason = params.reason?.trim() || 'tanpa keterangan';
    return {
      tone: 'error',
      message: `Keputusan tidak dijalankan karena email gagal (${reason}). Status tugas tidak berubah dan usulan tetap menunggu.`,
    };
  }

  if (params.stale !== undefined) {
    return {
      tone: 'warn',
      message: 'Usulan ini sudah diproses sebelumnya, jadi tidak ada yang dikirim ulang.',
    };
  }

  if (params.rejected !== undefined) {
    return { tone: 'ok', message: 'Usulan ditolak. Tidak ada email yang dikirim.' };
  }

  if (params.updated !== undefined) {
    return { tone: 'ok', message: 'Perpanjangan disetujui. Tenggat tugas diperbarui.' };
  }

  if (params.queued !== undefined) {
    return {
      tone: 'warn',
      message:
        'Keputusan tersimpan. Email belum dikonfigurasi, jadi pengingat hanya tercatat di audit dan halaman Persetujuan.',
    };
  }

  if (params.sent !== undefined) {
    return { tone: 'ok', message: 'Keputusan tersimpan dan email terkirim.' };
  }

  // Tautan lama `?done=1` tidak menyimpan hasil pengiriman, jadi jangan diklaim.
  if (params.done !== undefined) {
    return { tone: 'ok', message: 'Keputusan tersimpan.' };
  }

  return null;
}
