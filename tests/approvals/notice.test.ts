import { describe, expect, it } from 'vitest';
import { approvalNotice } from '@/features/approvals/notice';

describe('banner hasil gerbang 2', () => {
  it('tidak menampilkan apa pun bila tidak ada hasil', () => {
    expect(approvalNotice({})).toBeNull();
  });

  it('kegagalan kirim menang atas kabar baik', () => {
    const notice = approvalNotice({ failed: '1', reason: 'resend 500', sent: '1' });
    expect(notice?.tone).toBe('error');
    expect(notice?.message).toContain('resend 500');
  });

  it('kegagalan kirim tanpa alasan tetap terbaca', () => {
    const notice = approvalNotice({ failed: '1' });
    expect(notice?.tone).toBe('error');
    expect(notice?.message).toContain('tanpa keterangan');
  });

  it('mode demo menjelaskan email tidak dikonfigurasi tanpa menyebut inbox', () => {
    const notice = approvalNotice({ queued: '1' });
    expect(notice?.tone).toBe('warn');
    expect(notice?.message).toContain('belum dikonfigurasi');
    expect(notice?.message).toContain('halaman Persetujuan');
    expect(notice?.message).not.toContain('inbox');
  });

  it('penolakan menyatakan tidak ada email terkirim', () => {
    const notice = approvalNotice({ rejected: '1' });
    expect(notice?.tone).toBe('ok');
    expect(notice?.message).toContain('Tidak ada email');
  });

  it('usulan basi tidak diklaim terkirim', () => {
    const notice = approvalNotice({ stale: '1', sent: '1' });
    expect(notice?.tone).toBe('warn');
    expect(notice?.message).toContain('sudah diproses');
  });

  it('keberhasilan hanya diklaim bila email benar-benar terkirim', () => {
    expect(approvalNotice({ sent: '1' })?.message).toContain('email terkirim');
  });

  it('tautan lama tanpa hasil tidak mengklaim email terkirim', () => {
    const notice = approvalNotice({ done: '1' });
    expect(notice?.message).toBe('Keputusan tersimpan.');
  });

  it('perpanjangan diumumkan sebagai tenggat yang diperbarui', () => {
    const notice = approvalNotice({ updated: '1' });
    expect(notice?.tone).toBe('ok');
    expect(notice?.message).toContain('Tenggat tugas diperbarui');
  });

  it('isian kosong tidak diklaim terkirim', () => {
    const notice = approvalNotice({ invalid: '1', reason: 'Subjek tidak boleh kosong' });
    expect(notice?.tone).toBe('error');
    expect(notice?.message).toContain('Subjek tidak boleh kosong');
    expect(notice?.message).toContain('Tidak ada yang dikirim');
  });

  it('menampilkan pesan galat eksplisit dari parameter err', () => {
    const notice = approvalNotice({ err: 'Masuk sebagai PM untuk memutuskan persetujuan', sent: '1' });
    expect(notice).toEqual({
      tone: 'error',
      message: 'Masuk sebagai PM untuk memutuskan persetujuan',
    });
    expect(approvalNotice({ err: '   ' })).toBeNull();
  });
});