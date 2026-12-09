export type NoticeTone = 'ok' | 'warn' | 'error';

export type Notice = { tone: NoticeTone; message: string };

/**
 * Parameter hasil keputusan gerbang 2 di URL `/approvals`. Dipisah dari hasil
 * service supaya halaman tetap tipis dan pesannya bisa diuji tanpa server.
 */
export type ApprovalResultParams = {
  sent?: string;
  queued?: string;
  failed?: string;
  reason?: string;
  rejected?: string;
  stale?: string;
  done?: string;
};

/**
 * Satu banner mewakili satu hasil. Kegagalan kirim diperiksa lebih dulu,
 * karena pengguna harus tahu email tidak keluar walau statusnya sudah berubah.
 */
export function approvalNotice(params: ApprovalResultParams): Notice | null {
  if (params.failed !== undefined) {
    const reason = params.reason?.trim() || 'tanpa keterangan';
    return {
      tone: 'error',
      message: `Keputusan tersimpan, tetapi email gagal terkirim (${reason}). Status tugas sudah berubah dan kejadiannya tercatat di audit.`,
    };
  }

  if (params.stale !== undefined) {
    return {
      tone: 'warn',
      message: 'Usulan ini sudah diproses sebelumnya, jadi tidak ada yang dikirim ulang.',
    };
  }

  if (params.rejected !== undefined) {
    return {
      tone: 'ok',
      message: 'Usulan ditolak. Tidak ada email yang dikirim.',
    };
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