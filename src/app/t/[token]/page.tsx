import { submitTaskStatusAction } from '@/app/actions';
import { Card, Chip } from '@/components/ui';
import { getDb } from '@/lib/db';
import { fmtDate, fmtDateTime, STATUS_LABEL } from '@/lib/format';
import { verifyTaskToken } from '@/lib/token';

export const dynamic = 'force-dynamic';

export default async function MemberTaskPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ ok?: string; err?: string }>;
}) {
  const { token } = await params;
  const { ok, err } = await searchParams;
  const taskId = verifyTaskToken(token.length > 120 ? token : decodeURIComponent(token));

  const db = await getDb();
  const task = taskId ? db.tasks.find((t) => t.id === taskId) : undefined;

  if (!task) {
    return (
      <Card className="mx-auto max-w-xl px-6 py-8">
        <h1 className="font-serif text-2xl">Tautan tidak valid</h1>
        <p className="mt-2 text-sm text-muted">
          Tautan ini hanya berlaku untuk satu tugas. Minta tautan baru dari pengelola rapat.
        </p>
      </Card>
    );
  }

  const events = db.events
    .filter((event) => event.taskId === task.id)
    .sort((a, b) => b.at.localeCompare(a.at));

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <p className="text-xs uppercase tracking-[0.18em] text-muted">Louis · satu tugas</p>
      <Card className="px-6 py-6">
        <h1 className="font-serif text-2xl leading-snug">{task.title}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Chip tone={task.status === 'done' ? 'neutral' : 'accent'}>{STATUS_LABEL[task.status]}</Chip>
          <span className="text-xs text-muted">Tenggat {fmtDate(task.dueDate)}</span>
        </div>
        {task.quote ? (
          <blockquote className="mt-4 border-l-2 border-line pl-3 text-xs leading-relaxed text-muted">
            “{task.quote}”
          </blockquote>
        ) : null}

        {ok ? (
          <p className="mt-4 rounded-md border border-accent/25 bg-accent-soft px-3 py-2 text-sm text-accent">
            Tersimpan. Pengelola rapat melihat perubahan ini.
          </p>
        ) : null}
        {err ? (
          <p className="mt-4 rounded-md border border-warn/25 bg-warn-soft px-3 py-2 text-sm text-warn">
            {err}
          </p>
        ) : null}

        <form action={submitTaskStatusAction} className="mt-5 space-y-3">
          <input type="hidden" name="token" value={token} />
          <label className="block text-sm">
            <span className="mb-1 block text-xs uppercase tracking-wider text-muted">
              Bukti atau catatan
            </span>
            <textarea
              name="evidence"
              rows={3}
              placeholder="Tautan hasil kerja, atau alasan bila terhambat"
              className="w-full rounded-md border border-line bg-paper px-3 py-2 text-sm"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              name="action"
              value="done"
              className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              Selesai
            </button>
            <button
              type="submit"
              name="action"
              value="blocked"
              className="rounded-md border border-line bg-paper px-3 py-1.5 text-sm font-medium text-muted hover:text-warn"
            >
              Terhambat
            </button>
            <button
              type="submit"
              name="action"
              value="extension"
              className="rounded-md border border-line bg-paper px-3 py-1.5 text-sm font-medium text-muted hover:text-accent"
            >
              Butuh 3 hari lagi
            </button>
          </div>
          <p className="text-xs text-muted">
            Hanya pemilik tugas yang bisa menutup, dan hanya dengan bukti. Louis tidak pernah menutup
            tugas atas namanya sendiri.
          </p>
        </form>
      </Card>

      <Card className="px-6 py-5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">Riwayat</h2>
        <ol className="mt-3 space-y-3">
          {events.map((event) => (
            <li key={event.id} className="text-xs">
              <span className="text-muted">{fmtDateTime(event.at)}</span>
              <span className="mx-2 text-line">·</span>
              <span>{event.actor}</span>
              <p className="mt-0.5 text-muted">{event.note}</p>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
