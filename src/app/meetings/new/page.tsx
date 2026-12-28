import Link from 'next/link';
import { createMeetingAction } from '@/app/actions';
import { PmOnlyNotice } from '@/components/pm-only-notice';
import { SubmitButton } from '@/components/submit-button';
import { PageTitle, Section, SectionHead, btnPrimary, inputCls } from '@/components/ui';
import { isPmSession } from '@/features/auth/guard';
import { today } from '@/lib/date';
import { getSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

const SAMPLE = `Rapat koordinasi peluncuran katalog baru.

Dinda: Kita bagi tugas ya. Sinta, tolong susun struktur katalog dan copy halaman utama, paling lambat Jumat.
Sinta: Baik, saya susun strukturnya dan copy awal.
Dinda: Rani, kamu bandingkan harga lima kompetitor, selesai minggu depan.
Rani: Siap, saya kumpulkan minggu depan.
Dinda: Bagas, siapkan komponen galeri produk, tapi tunggu struktur dari Sinta dulu.
Bagas: Oke, kalau strukturnya Jumat, komponen saya mulai Senin.
Dinda: Dan tolong semua kirim laporan progres tiap Rabu sore.
Rani: Siap.`;

export default async function NewMeetingPage({
  searchParams,
}: {
  searchParams: Promise<{ err?: string; sample?: string }>;
}) {
  const params = await searchParams;
  const canWrite = isPmSession(await getSession());
  const transcript = params.sample ? SAMPLE : '';
  const dateDefault = today();
  const errorMessage =
    params.err === '1'
      ? 'Judul wajib diisi dan transkrip minimal 40 karakter.'
      : (params.err?.trim() ?? '');

  return (
    <div>
      <Link href="/" className="text-[13px] text-muted transition-colors hover:text-brand">
        Kembali ke dasbor
      </Link>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <PageTitle meta="Setiap usulan wajib membawa kutipan asli dari transkrip. Usulan yang kutipannya tidak cocok dibuang sebelum sampai ke meja review.">
          Tempel transkrip, Louis menyaring komitmen.
        </PageTitle>
        <Link
          href="/meetings/online"
          className="inline-flex h-9 shrink-0 items-center rounded-md border border-line bg-surface px-3.5 text-sm font-medium text-ink transition-colors hover:border-ink/30"
        >
          Buat rapat online
        </Link>
      </div>

      {errorMessage ? (
        <p
          role="alert"
          className="mt-6 rounded-md border border-danger/30 bg-flagsoft px-4 py-3 text-sm text-danger"
        >
          {errorMessage}
        </p>
      ) : null}

      <Section className="mt-8">
        <SectionHead title="Transkrip" hint="teks rapat, notulen, atau hasil transkripsi" />
        {!canWrite ? (
          <PmOnlyNotice action="membuat rapat baru" next="/meetings/new" />
        ) : (
        <form action={createMeetingAction} className="space-y-5 py-5">
          <div className="grid gap-5 sm:grid-cols-[1fr_180px]">
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-muted">Judul rapat</span>
              <input
                name="title"
                required
                maxLength={120}
                placeholder="Weekly klien Nusa Retail"
                className={`${inputCls} w-full`}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-muted">Tanggal</span>
              <input
                type="date"
                name="date"
                defaultValue={dateDefault}
                className={`${inputCls} w-full font-mono text-[13px]`}
              />
            </label>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-[13px] text-muted">Transkrip</span>
            <textarea
              name="transcript"
              required
              minLength={40}
              rows={14}
              defaultValue={transcript}
              placeholder="Tempel transkrip rapat di sini"
              className="w-full rounded-md border border-line bg-surface px-3 py-3 font-mono text-[13px] leading-[1.8] transition-colors hover:border-ink/25"
            />
          </label>

          <div className="flex flex-wrap items-center gap-4">
            <SubmitButton label="Simpan dan ekstrak" pendingLabel="Menyimpan..." className={btnPrimary} />
            <Link href="/meetings/new?sample=1" className="text-[13px] text-muted hover:text-brand">
              Isi contoh transkrip
            </Link>
          </div>
        </form>
        )}
      </Section>
    </div>
  );
}
