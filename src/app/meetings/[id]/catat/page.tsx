import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  Section,
  SectionHead,
  btnPrimary,
  btnSecondary,
} from '@/components/ui';
import { LiveRecorder } from '@/features/meetings/live-recorder';
import { getDb } from '@/lib/db';
import { fmtDate } from '@/lib/format';
import { requirePageSession } from '@/lib/guards';
import { DEFAULT_WORKSPACE_ID } from '@/lib/tenancy';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export default async function RecordMeetingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; err?: string }>;
}) {
  const { id } = await params;
  const { saved, err } = await searchParams;
  const session = await requirePageSession(`/meetings/${id}/catat`);
  const db = await getDb(session.workspaceId ?? DEFAULT_WORKSPACE_ID);
  const meeting = db.meetings.find((m) => m.id === id);
  if (!meeting) notFound();

  const isPm = session.role === 'pm';
  const backHref = isPm ? `/meetings/${meeting.id}` : '/tasks/mine';
  const backLabel = isPm ? 'Kembali ke rapat' : 'Kembali ke Tugas saya';

  return (
    <div>
      <Link href={backHref} className="text-[13px] text-muted transition-colors hover:text-brand">
        {backLabel}
      </Link>

      <header className="mt-4 max-w-2xl">
        <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.01em]">
          Catat rapat langsung.
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted">
          <span className="font-medium text-ink">{meeting.title}</span> · {fmtDate(meeting.date)}.
          Semua anggota workspace bisa memakai halaman ini. Suara diproses Gemini untuk menjadi
          transkrip; transkrip dan ringkasan disimpan di workspace ini.
        </p>
      </header>

      {saved === '1' ? (
        <p role="status" className="mt-5 border-l-2 border-brand bg-surface px-4 py-3 text-sm">
          Transkrip dan ringkasan tersimpan. Tugas usulan menunggu review PM di Gerbang 1.
        </p>
      ) : null}
      {err ? (
        <p
          role="alert"
          className="mt-5 rounded-md border border-danger/30 bg-flagsoft px-4 py-3 text-sm text-danger"
        >
          {err}
        </p>
      ) : null}

      {meeting.meetingUrl ? (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <a
            href={meeting.meetingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={btnPrimary}
          >
            Buka ruang rapat online
          </a>
          <p className="text-[13px] text-muted">
            Buka di tab lain, lalu kembali ke sini dan pilih Audio tab.
          </p>
        </div>
      ) : null}

      {meeting.summary ? (
        <Section className="mt-8">
          <SectionHead
            title="Ringkasan rapat"
            hint={meeting.status === 'approved' ? 'tugas rapat ini sudah disetujui' : 'dibuat otomatis dari transkrip'}
          />
          <p className="whitespace-pre-line pb-5 text-sm leading-relaxed">{meeting.summary}</p>
        </Section>
      ) : null}

      {meeting.status === 'approved' ? (
        <p className="mt-6 border-l-2 border-line bg-surface px-4 py-3 text-[13px] leading-relaxed text-muted">
          Rapat ini sudah disetujui. Mencatat ulang hanya memperbarui transkrip dan ringkasan;
          tugas yang sudah aktif tidak berubah.
        </p>
      ) : (
        <p className="mt-6 border-l-2 border-line bg-surface px-4 py-3 text-[13px] leading-relaxed text-muted">
          Transkrip sebelumnya (jika ada) dimuat di kotak teks. Hapus dulu bila ingin mulai dari
          kosong; hasil rekaman baru akan ditambahkan di belakang teks yang ada.
        </p>
      )}

      <LiveRecorder meetingId={meeting.id} initialTranscript={meeting.transcript} />

      {!isPm ? (
        <p className="mt-8 text-[13px] text-muted">
          PM kamu dapat membuka hasilnya di{' '}
          <Link href="/tasks" className="font-medium text-brand hover:underline">
            daftar tugas
          </Link>{' '}
          dan menyetujui usulan di Gerbang 1.
        </p>
      ) : (
        <div className="mt-8">
          <Link href={`/meetings/${meeting.id}`} className={btnSecondary}>
            Lihat detail rapat & Gerbang 1
          </Link>
        </div>
      )}
    </div>
  );
}
