import Link from 'next/link';
import { notFound } from 'next/navigation';
import { approveDraftsAction, attachTranscriptAction, extractMeetingAction } from '@/app/actions';
import { PmOnlyNotice } from '@/components/pm-only-notice';
import { SubmitButton } from '@/components/submit-button';
import {
  Empty,
  Initials,
  Section,
  SectionHead,
  StatusText,
  btnPrimary,
  btnSecondary,
} from '@/components/ui';
import { Gate1Form } from '@/features/meetings/gate1-form';
import { isLowConfidence } from '@/features/meetings/gate1';
import { formatMeetingDate } from '@/features/meetings/online';
import { dueInfo } from '@/features/tasks/view';
import { getDb } from '@/lib/db';
import { fmtDate, fmtDateTime } from '@/lib/format';
import { requirePagePm } from '@/lib/guards';
import { DEFAULT_WORKSPACE_ID } from '@/lib/tenancy';

export const dynamic = 'force-dynamic';

export default async function MeetingDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    saved?: string;
    err?: string;
    invited?: string;
    failed?: string;
    reason?: string;
  }>;
}) {
  const { id } = await params;
  const { saved, err, invited, failed, reason } = await searchParams;
  const session = await requirePagePm(`/meetings/${id}`);
  const db = await getDb(session.workspaceId ?? DEFAULT_WORKSPACE_ID);
  const canWrite = true;
  const meeting = db.meetings.find((m) => m.id === id);
  if (!meeting) notFound();

  const online = Boolean(meeting.meetingUrl && meeting.startTime);
  const hasTranscript = meeting.transcript.trim().length >= 40;
  const attendees = (meeting.attendeeIds ?? [])
    .map((personId) => db.people.find((p) => p.id === personId))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const drafts = db.tasks.filter((t) => t.meetingId === id && t.status === 'draft');
  const committed = db.tasks.filter(
    (t) => t.meetingId === id && t.status !== 'draft' && t.status !== 'dropped'
  );
  const dropped = db.tasks.filter((t) => t.meetingId === id && t.status === 'dropped').length;

  const statusWord =
    meeting.status === 'drafted'
      ? 'belum diekstrak'
      : meeting.status === 'extracted'
        ? 'menunggu review'
        : 'disetujui';

  return (
    <div>
      <Link href="/" className="text-[13px] text-muted transition-colors hover:text-brand">
        Kembali ke dasbor
      </Link>

      <header className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.01em]">
          {meeting.title}
        </h1>
        <span className="text-[13px] text-muted">{statusWord}</span>
      </header>
      <p className="mt-2 font-mono text-[13px] text-muted tnum">
        {online
          ? `${formatMeetingDate(meeting.date)}, ${meeting.startTime} WIB, ${meeting.durationMinutes ?? 60} menit`
          : `${fmtDate(meeting.date)}, ${meeting.transcript.length} karakter transkrip`}
        {dropped > 0 ? `, ${dropped} usulan dibuang` : ''}
      </p>

      <div className="mt-4">
        <Link href={`/meetings/${meeting.id}/catat`} className={btnSecondary}>
          Catat rapat langsung
        </Link>
      </div>

      {saved === '1' ? (
        <p className="mt-5 border-l-2 border-brand bg-surface px-4 py-3 text-sm">
          Tugas aktif. Louis akan menagih mengikuti aturan, dan setiap pengingat tetap menunggu
          persetujuanmu.
        </p>
      ) : null}

      {saved === 'online' ? (
        <p className="mt-5 border-l-2 border-brand bg-surface px-4 py-3 text-sm">
          Ruang online dibuat.
          {invited && Number(invited) > 0 ? ` Undangan terkirim ke ${invited} peserta.` : ''}
          {failed && Number(failed) > 0 ? ` ${failed} undangan gagal dikirim.` : ''}
          {reason ? ` Undangan tidak dikirim: ${reason}.` : ''}
        </p>
      ) : null}

      {saved === 'transcript' ? (
        <p className="mt-5 border-l-2 border-brand bg-surface px-4 py-3 text-sm">
          Transkrip tersimpan. Jalankan Louis untuk menyaring komitmen.
        </p>
      ) : null}

      {saved === 'notes' ? (
        <p className="mt-5 border-l-2 border-brand bg-surface px-4 py-3 text-sm">
          Transkrip dan ringkasan tersimpan. Usulan tugas ada di Gerbang 1 di bawah.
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

      {meeting.summary ? (
        <Section className="mt-8">
          <SectionHead title="Ringkasan rapat" hint="dibuat otomatis dari transkrip" />
          <p className="whitespace-pre-line pb-5 text-sm leading-relaxed">{meeting.summary}</p>
        </Section>
      ) : null}

      {online ? (
        <Section className="mt-8">
          <SectionHead
            title="Rapat online"
            hint={`${meeting.startTime} WIB, ${meeting.durationMinutes ?? 60} menit`}
          />
          <div className="space-y-4 py-5">
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={meeting.meetingUrl ?? '#'}
                target="_blank"
                rel="noopener noreferrer"
                className={btnPrimary}
              >
                Buka ruang online
              </a>
              <a href={`/meetings/${meeting.id}/ics`} className={btnSecondary}>
                Unduh kalender (.ics)
              </a>
            </div>
            <p className="break-all font-mono text-[12px] text-muted">{meeting.meetingUrl}</p>
            <div>
              <p className="text-[13px] text-muted">Peserta diundang:</p>
              {attendees.length === 0 ? (
                <p className="mt-1 text-[13px] text-muted">
                  Belum ada peserta dipilih. Bagikan tautan di atas secara manual.
                </p>
              ) : (
                <ul className="mt-1 space-y-1 text-[13px]">
                  {attendees.map((person) => (
                    <li key={person.id}>
                      <span className="font-medium">{person.name}</span>{' '}
                      <span className="font-mono text-[12px] text-muted">{person.email}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <p className="text-[13px] leading-relaxed text-muted">
              Ruang ini memakai Jitsi Meet publik; siapa pun yang memiliki tautan dapat bergabung.
            </p>
          </div>
        </Section>
      ) : null}

      {online && !hasTranscript ? (
        <Section className="mt-8">
          <SectionHead
            title="Tempel transkrip setelah rapat"
            hint="minimal 40 karakter, supaya Louis bisa menyaring komitmen"
          />
          {canWrite ? (
            <form action={attachTranscriptAction} className="space-y-4 py-5">
              <input type="hidden" name="meetingId" value={meeting.id} />
              <label className="block">
                <span className="mb-1.5 block text-[13px] text-muted">Transkrip rapat</span>
                <textarea
                  name="transcript"
                  required
                  minLength={40}
                  rows={10}
                  placeholder="Tempel transkrip rapat di sini setelah rapat selesai"
                  className="w-full rounded-md border border-line bg-surface px-3 py-3 font-mono text-[13px] leading-[1.8] transition-colors hover:border-ink/25"
                />
              </label>
              <SubmitButton label="Simpan transkrip" pendingLabel="Menyimpan..." className={btnPrimary} />
            </form>
          ) : (
            <PmOnlyNotice
              action="menempelkan transkrip rapat"
              next={`/meetings/${meeting.id}`}
            />
          )}
        </Section>
      ) : null}

      {meeting.status === 'drafted' && hasTranscript ? (
        <Section className="mt-8">
          <SectionHead
            title="Ekstraksi tindak lanjut"
            hint="model memilih komitmen, aturan memeriksa kutipan, pemilik, dan tanggal"
          />
          {canWrite ? (
            <form action={extractMeetingAction} className="py-5">
              <input type="hidden" name="meetingId" value={meeting.id} />
              <p className="max-w-xl text-sm leading-relaxed text-muted">
                Transkrip diproses sekali. Hasilnya selalu draft, tidak ada tugas aktif sebelum kamu
                menyetujui.
              </p>
              <div className="mt-4">
                <SubmitButton label="Jalankan Louis" pendingLabel="Memproses..." className={btnPrimary} />
              </div>
            </form>
          ) : (
            <PmOnlyNotice
              action="menjalankan ekstraksi Louis"
              next={`/meetings/${meeting.id}`}
            />
          )}
        </Section>
      ) : null}

      {meeting.trace.length > 0 ? (
        <Section className="mt-8">
          <SectionHead title="Jejak agen" hint="langkah dan tool yang dipanggil, apa adanya" />
          <details className="group" open>
            <summary className="flex items-center justify-between py-3 text-[13px] font-medium text-brand">
              <span className="group-open:hidden">Lihat {meeting.trace.length} langkah</span>
              <span className="hidden group-open:inline">Sembunyikan langkah</span>
              <span
                aria-hidden
                className="font-mono text-base transition-transform group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <ol className="pb-4">
              {meeting.trace.map((step, index) => (
                <li key={`${step.tool}-${index}`} className="border-t border-line/70 py-3">
                  <p className="font-mono text-[12px] text-muted tnum">
                    {String(index + 1).padStart(2, '0')}
                  </p>
                  <p className="mt-1 font-mono text-[13px]">{step.tool}</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted">
                    masuk: {step.input}
                  </p>
                  <p className="text-[13px] leading-relaxed text-muted">
                    keluar: {step.output}
                  </p>
                </li>
              ))}
            </ol>
          </details>
        </Section>
      ) : null}

      {meeting.status === 'extracted' && drafts.length > 0 ? (
        <Section className="mt-8">
          <SectionHead
            title="Gerbang 1"
            hint="ubah pemilik atau tenggat bila perlu, hilangkan centang untuk membuang"
          />
          {canWrite ? (
          <Gate1Form action={approveDraftsAction}>
            <input type="hidden" name="meetingId" value={meeting.id} />
            <ul>
              {drafts.map((task) => {
                const low = isLowConfidence(task);
                return (
                  <li key={task.id} className="border-t border-line py-4">
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        name={`keep_${task.id}`}
                        defaultChecked
                        aria-label={`Simpan ${task.title}`}
                        className="mt-2 size-4 accent-[#0e3b2e]"
                      />
                      <div className="min-w-0 flex-1 space-y-2">
                        <input
                          name={`title_${task.id}`}
                          defaultValue={task.title}
                          aria-label="Judul tugas"
                          className="w-full rounded-md border border-transparent bg-transparent px-1 py-1 text-[15px] font-medium transition-colors hover:border-line focus:border-line"
                        />
                        <blockquote className="border-l-2 border-line pl-3 font-mono text-[13px] leading-[1.7] text-muted">
                          {task.quote}
                        </blockquote>
                        <div className="flex flex-wrap items-center gap-2 text-[13px]">
                          <select
                            name={`owner_${task.id}`}
                            defaultValue={task.ownerId ?? ''}
                            aria-label="Pemilik"
                            className="h-8 rounded-md border border-line bg-surface px-2 text-[13px]"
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
                            className="h-8 rounded-md border border-line bg-surface px-2 font-mono text-[12px]"
                          />
                          <span className={low ? 'text-danger' : 'text-muted'}>
                            keyakinan {Math.round(task.confidence * 100)}%
                          </span>
                          {task.recurring ? <span className="text-flag">berulang</span> : null}
                        </div>
                        {low ? (
                          <label className="flex items-start gap-2 rounded-md border border-danger/30 bg-flagsoft px-3 py-2 text-[13px] leading-relaxed text-danger">
                            <input
                              type="checkbox"
                              name={`confirm_${task.id}`}
                              className="mt-0.5 size-4 accent-[#8f2a20]"
                            />
                            <span>
                              Keyakinan di bawah 60%. Sudah saya baca kutipannya dan memutuskan
                              mengaktifkan tugas ini.
                            </span>
                          </label>
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line py-4">
              <SubmitButton label="Setujui dan aktifkan" pendingLabel="Mengaktifkan..." className={btnPrimary} />
              <p className="text-[13px] text-muted">
                Tugas tanpa pemilik tetap tersimpan, tapi tidak ditagih sampai kamu menentukannya.
              </p>
            </div>
          </Gate1Form>
          ) : (
            <div>
              <PmOnlyNotice
                action="menyetujui atau mengubah usulan di gerbang 1"
                next={`/meetings/${meeting.id}`}
              />
              <ul>
                {drafts.map((task) => {
                  const low = isLowConfidence(task);
                  return (
                    <li key={task.id} className="border-t border-line py-4">
                      <p className="text-[15px] font-medium">{task.title}</p>
                      <blockquote className="mt-2 border-l-2 border-line pl-3 font-mono text-[13px] leading-[1.7] text-muted">
                        {task.quote}
                      </blockquote>
                      <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-muted">
                        <span>{task.ownerName || 'Belum ditentukan'}</span>
                        <span className="font-mono text-[12px]">
                          {task.dueDate ? fmtDate(task.dueDate) : 'tanpa tenggat'}
                        </span>
                        <span className={low ? 'text-danger' : 'text-muted'}>
                          keyakinan {Math.round(task.confidence * 100)}%
                        </span>
                      </p>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </Section>
      ) : null}

      {committed.length > 0 ? (
        <Section className="mt-8">
          <SectionHead title="Tugas dari rapat ini" />
          <ul>
            {committed.map((task) => {
              const due = dueInfo(task);
              return (
                <li key={task.id} className="flex items-center gap-3 border-t border-line/70 py-3.5">
                  <Initials name={task.ownerName} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-medium">{task.title}</p>
                    <p className="mt-0.5 text-[13px] text-muted">
                      {task.ownerName}, dibuat {fmtDateTime(task.createdAt)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <StatusText tone={due.tone}>{due.label}</StatusText>
                    {due.date ? (
                      <span className="mt-0.5 block font-mono text-[12px] text-muted tnum">
                        {due.date}
                      </span>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </Section>
      ) : null}

      {meeting.status === 'extracted' && drafts.length === 0 ? (
        <Section className="mt-8">
          <Empty>Tidak ada usulan yang lolos pemeriksaan kutipan.</Empty>
        </Section>
      ) : null}
    </div>
  );
}
