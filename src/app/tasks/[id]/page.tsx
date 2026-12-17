import Link from 'next/link';
import { notFound } from 'next/navigation';
import { updateTaskAction } from '@/app/actions';
import { SubmitButton } from '@/components/submit-button';
import {
  Initials,
  PageTitle,
  Section,
  SectionHead,
  StatusText,
  btnPrimary,
  btnSecondary,
  inputCls,
} from '@/components/ui';
import { activePeople } from '@/features/people/service';
import { dueInfo, statusWord } from '@/features/tasks/view';
import { canWrite, getViewer } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { fmtDateTime } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function TaskDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; err?: string }>;
}) {
  const { id } = await params;
  const { saved, err } = await searchParams;
  const viewer = await getViewer();
  const writable = canWrite(viewer);
  const db = await getDb();
  const task = db.tasks.find((t) => t.id === id);
  if (!task) notFound();
  const selectable = activePeople(db.people);

  const due = dueInfo(task);
  const events = db.events
    .filter((event) => event.taskId === task.id)
    .sort((a, b) => b.at.localeCompare(a.at));
  const closed = task.status === 'done' || task.status === 'dropped';

  return (
    <div>
      <Link href="/tasks" className="text-[13px] text-muted transition-colors hover:text-brand">
        Kembali ke tugas
      </Link>

      <div className="mt-4 flex flex-wrap items-baseline gap-x-3">
        <PageTitle>{task.title}</PageTitle>
      </div>

      <p className="mt-2 flex flex-wrap items-baseline gap-x-3 text-[13px]">
        <StatusText tone={due.tone}>{due.label}</StatusText>
        <span className="text-muted">{statusWord(task)}</span>
        <span className="font-mono text-[12px] text-muted tnum">
          {task.dueDate ? `tenggat ${due.date}` : 'tanpa tenggat'}
        </span>
      </p>

      {task.status === 'escalated' ? (
        <p className="mt-5 border-l-2 border-danger bg-surface px-4 py-3 text-sm">
          Tugas ini sudah dieskalasi, jadi penjadwal tidak menyentuhnya lagi. Jadwalkan ulang atau
          batalkan lewat form di bawah.
        </p>
      ) : null}

      {saved && writable ? (
        <p className="mt-5 border-l-2 border-brand bg-surface px-4 py-3 text-sm">Perubahan tersimpan.</p>
      ) : null}
      {err && writable ? (
        <p
          role="alert"
          className="mt-5 rounded-md border border-danger/30 bg-flagsoft px-4 py-3 text-sm text-danger"
        >
          {err}
        </p>
      ) : null}

      {!writable ? (
        <p className="mt-5 border-l-2 border-line bg-surface px-4 py-3 text-sm text-muted">
          Mengubah tugas hanya untuk PM.{' '}
          <Link href={`/login?next=/tasks/${task.id}`} className="font-medium text-brand hover:underline">
            Masuk sebagai PM
          </Link>
          .
        </p>
      ) : null}

      {writable ? (
      <Section className="mt-8">
        <SectionHead
          title="Ubah tugas"
          hint="ganti pemilik, geser tenggat, atau batalkan"
        />
        <form action={updateTaskAction} className="space-y-5 py-5">
          <input type="hidden" name="taskId" value={task.id} />

          <label className="block">
            <span className="mb-1.5 block text-[13px] text-muted">Judul</span>
            <input
              name="title"
              defaultValue={task.title}
              disabled={closed}
              className={`${inputCls} w-full`}
            />
          </label>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-muted">Pemilik</span>
              <select
                name="ownerId"
                defaultValue={task.ownerId ?? ''}
                disabled={closed}
                className={`${inputCls} w-full`}
              >
                <option value="">Belum ditentukan</option>
                {selectable.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-[13px] text-muted">Tenggat</span>
              <input
                type="date"
                name="dueDate"
                defaultValue={task.dueDate ?? ''}
                disabled={closed}
                className={`${inputCls} w-full font-mono text-[13px]`}
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <SubmitButton
              label="Simpan"
              pendingLabel="Menyimpan..."
              className={btnPrimary}
            />
            <SubmitButton
              name="intent"
              value="cancel"
              label="Batalkan tugas"
              pendingLabel="Membatalkan..."
              className={btnSecondary}
            />
            <p className="text-[13px] text-muted">
              Menutup tugas tetap hanya bisa dilakukan pemilik lewat tautannya.
            </p>
          </div>
        </form>
      </Section>
      ) : null}

      <Section className="mt-10">
        <SectionHead title="Riwayat" />
        <ol>
          {events.map((event) => (
            <li key={event.id} className="border-t border-line/70 py-3 text-[13px]">
              <div className="flex flex-wrap items-baseline gap-x-3">
                <span className="font-mono text-[12px] text-muted tnum">
                  {fmtDateTime(event.at)}
                </span>
                <span className="flex items-center gap-1.5 font-medium">
                  <Initials name={event.actor} />
                  {event.actor}
                </span>
              </div>
              <p className="mt-0.5 leading-relaxed text-muted">{event.note}</p>
            </li>
          ))}
        </ol>
      </Section>
    </div>
  );
}
