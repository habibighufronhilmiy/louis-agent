import Link from 'next/link';
import { createMeetingAction } from '@/app/actions';
import { Card, SectionTitle } from '@/components/ui';
import { today } from '@/lib/date';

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
  const transcript = params.sample ? SAMPLE : '';
  const dateDefault = today();

  return (
    <div className="space-y-6">
      <header className="max-w-2xl">
        <p className="text-xs uppercase tracking-[0.18em] text-muted">Rapat baru</p>
        <h1 className="mt-2 font-serif text-3xl leading-tight">Tempel transkrip, Louis menyaring komitmen</h1>
        <p className="mt-3 text-sm text-muted">
          Setiap usulan wajib membawa kutipan asli dari transkrip. Usulan yang kutipannya tidak cocok
          dibuang sebelum sampai ke meja review.
        </p>
      </header>

      {params.err ? (
        <p className="rounded-lg border border-warn/25 bg-warn-soft px-4 py-3 text-sm text-warn">
          Judul wajib diisi dan transkrip minimal 40 karakter.
        </p>
      ) : null}

      <Card>
        <SectionTitle title="Transkrip" hint="Teks rapat, notulen, atau hasil transkripsi" />
        <form action={createMeetingAction} className="space-y-4 px-5 py-5">
          <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
            <label className="block text-sm">
              <span className="mb-1 block text-xs uppercase tracking-wider text-muted">Judul rapat</span>
              <input
                name="title"
                required
                maxLength={120}
                placeholder="Weekly klien Nusa Retail"
                className="w-full rounded-md border border-line bg-paper px-3 py-2"
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block text-xs uppercase tracking-wider text-muted">Tanggal</span>
              <input
                type="date"
                name="date"
                defaultValue={dateDefault}
                className="w-full rounded-md border border-line bg-paper px-3 py-2"
              />
            </label>
          </div>

          <label className="block text-sm">
            <span className="mb-1 block text-xs uppercase tracking-wider text-muted">Transkrip</span>
            <textarea
              name="transcript"
              required
              minLength={40}
              rows={14}
              defaultValue={transcript}
              placeholder="Tempel transkrip rapat di sini…"
              className="w-full rounded-md border border-line bg-paper px-3 py-2 font-mono text-[13px] leading-relaxed"
            />
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              Simpan dan ekstrak
            </button>
            <Link href="/meetings/new?sample=1" className="text-sm text-muted hover:text-accent">
              Isi contoh transkrip
            </Link>
          </div>
        </form>
      </Card>
    </div>
  );
}
