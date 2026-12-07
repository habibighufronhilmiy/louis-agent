import Link from 'next/link';
import { notFound } from 'next/navigation';
import { approveDraftsAction, extractMeetingAction } from '@/app/actions';
import { Card, Chip, Empty, SectionTitle } from '@/components/ui';
import { getDb } from '@/lib/db';
import { fmtDate, fmtDateTime, STATUS_LABEL } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function MeetingDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { id } = await params;
  const { saved } = await searchParams;
  const db = await getDb();
  const meeting = db.meetings.find((m) => m.id === id);
  if (!meeting) notFound();

  const drafts = db.tasks.filter((t) => t.meetingId === id && t.status === 'draft');
  const committed = db.tasks.filter(
    (t) => t.meetingId === id && t.status !== 'draft' && t.status !== 'dropped'
  );
  const dropped = db.tasks.filter((t) => t.meetingId === id && t.status === 'dropped').length;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/" className="text-xs text-muted hover:text-accent">
          ← Dasbor
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="font-serif text-3xl leading-tight">{meeting.title}</h1>
          <Chip tone={meeting.status === 'approved' ? 'accent' : 'neutral'}>
            {meeting.status === 'drafted'
              ? 'Belum diekstrak'
              : meeting.status === 'extracted'
                ? 'Menunggu review'
                : 'Disetujui'}
          </Chip>
        </div>
        <p className="mt-2 text-sm text-muted">
          {fmtDate(meeting.date)} · {meeting.transcript.length} karakter transkrip
          {dropped > 0 ? ` · ${dropped} usulan dibuang` : ''}
        </p>
      </div>

      {saved ? (
        <p className="rounded-lg border border-accent/25 bg-accent-soft px-4 py-3 text-sm text-accent">
          Tugas aktif. Louis akan menagih mengikuti aturan, dan setiap pengingat tetap menunggu
          persetujuanmu.
        </p>
      ) : null}

      {meeting.status === 'drafted' ? (
        <Card>
          <SectionTitle
            title="Ekstraksi tindak lanjut"
            hint="Model memilih komitmen, aturan deterministik memeriksa kutipan, pemilik, dan tanggal"
          />
          <form action={extractMeetingAction} className="px-5 py-5">
            <input type="hidden" name="meetingId" value={meeting.id} />
            <p className="mb-4 text-sm text-muted">
              Transkrip akan diproses sekali. Hasilnya selalu berupa draft, tidak ada tugas aktif
              sebelum kamu menyetujui.
            </p>
            <button
              type="submit"
              className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              Jalankan Louis
            </button>
          </form>
        </Card>
      ) : null}

      {meeting.trace.length > 0 ? (
        <Card>
          <SectionTitle title="Jejak agen" hint="Langkah dan tool yang dipanggil, apa adanya" />
          <details className="group">
            <summary className="cursor-pointer px-5 py-3 text-xs font-medium text-accent">
              Lihat {meeting.trace.length} langkah
            </summary>
            <ol className="space-y-3 px-5 pb-5">
              {meeting.trace.map((step, index) => (
                <li key={`${step.tool}-${index}`} className="rounded-md border border-line bg-paper p-3">
                  <p className="font-mono text-xs text-ink">
                    {index + 1}. {step.tool}
                  </p>
                  <p className="mt-1 text-xs text-muted">masuk: {step.input}</p>
                  <p className="text-xs text-muted">keluar: {step.output}</p>
                </li>
              ))}
            </ol>
          </details>
        </Card>
      ) : null}

      {meeting.status === 'extracted' && drafts.length > 0 ? (
        <Card>
          <SectionTitle
            title="Gerbang 1 — review usulan"
            hint="Ubah pemilik atau tenggat bila perlu. Hilangkan centang untuk membuang."
          />
          <form action={approveDraftsAction}>
            <input type="hidden" name="meetingId" value={meeting.id} />
            <ul className="divide-y divide-line">
              {drafts.map((task) => (
                <li key={task.id} className="px-5 py-5">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      name={`keep_${task.id}`}
                      defaultChecked
                      aria-label={`Simpan ${task.title}`}
                      className="mt-1.5 size-4 accent-[#0f6b5c]"
                    />
                    <div className="min-w-0 flex-1 space-y-2">
                      <input
                        name={`title_${task.id}`}
                        defaultValue={task.title}
                        className="w-full rounded-md border border-line bg-paper px-2 py-1.5 text-sm font-medium"
                      />
                      <blockquote className="border-l-2 border-line pl-3 text-xs leading-relaxed text-muted">
                        “{task.quote}”
                      </blockquote>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <select
                          name={`owner_${task.id}`}
                          defaultValue={task.ownerId ?? ''}
                          aria-label="Pemilik"
                          className="rounded-md border border-line bg-paper px-2 py-1.5"
                        >
                          <option value="">Belum ditentukan</option>
                          {db.people.map((person) => (
                            <option key={person.id} value={person.id}>
                              {person.name}
                            </option>
                          ))}
                        </select>
                        <input
                          type="date"
                          name={`due_${task.id}`}
                          defaultValue={task.dueDate ?? ''}
                          aria-label="Tenggat"
                          className="rounded-md border border-line bg-paper px-2 py-1.5"
                        />
                        <Chip tone={task.confidence < 0.6 ? 'warn' : 'neutral'}>
                          keyakinan {Math.round(task.confidence * 100)}%
                        </Chip>
                        {task.recurring ? <Chip tone="accent">berulang</Chip> : null}
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center gap-3 border-t border-line px-5 py-4">
              <button
                type="submit"
                className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
              >
                Setujui & aktifkan
              </button>
              <p className="text-xs text-muted">
                Tugas tanpa pemilik tetap disetujui, tapi tidak akan ditagih sampai kamu
                menentukannya.
              </p>
            </div>
          </form>
        </Card>
      ) : null}

      {committed.length > 0 ? (
        <Card>
          <SectionTitle title="Tugas dari rapat ini" />
          <ul className="divide-y divide-line">
            {committed.map((task) => (
              <li key={task.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{task.title}</p>
                  <p className="mt-1 text-xs text-muted">
                    {task.ownerName} · tenggat {fmtDate(task.dueDate)} · dibuat{' '}
                    {fmtDateTime(task.createdAt)}
                  </p>
                </div>
                <Chip tone={task.status === 'done' ? 'neutral' : 'accent'}>
                  {STATUS_LABEL[task.status]}
                </Chip>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {meeting.status === 'extracted' && drafts.length === 0 ? (
        <Card>
          <Empty>Tidak ada usulan yang lolos pemeriksaan kutipan.</Empty>
        </Card>
      ) : null}
    </div>
  );
}
