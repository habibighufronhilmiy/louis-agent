import { submitTaskStatusAction } from '@/app/actions';
import { SubmitButton } from '@/components/submit-button';
import {
  Section,
  SectionHead,
  StatusText,
  btnPrimary,
  btnSecondary,
  cx,
  inputCls,
} from '@/components/ui';
import { dueInfo, statusWord } from '@/features/tasks/view';
import { getDb } from '@/lib/db';
import { fmtDateTime } from '@/lib/format';
import { workspaceIdOf } from '@/lib/tenancy';
import { verifyTaskToken } from '@/lib/token';

const EXTENSION_DAYS = [1, 2, 3, 4, 5, 6, 7] as const;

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
  const verified = verifyTaskToken(token.length > 160 ? token : decodeURIComponent(token));

  const raw = await getDb();
  const found = verified ? raw.tasks.find((t) => t.id === verified.taskId) : undefined;
  const db = found ? await getDb(workspaceIdOf(found)) : raw;
  const task = found;

  if (!task || !verified) {
    return (
      <div className="mx-auto max-w-md py-8">
        <p className="font-mono text-[12px] text-muted">Louis, satu tugas</p>
        <h1 className="mt-3 text-2xl font-semibold">Tautan tidak valid</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Tautan ini hanya berlaku untuk satu tugas. Minta tautan baru dari pengelola rapat.
        </p>
      </div>
    );
  }

  const readOnly = verified.role === 'view';
  const due = dueInfo(task);
  const events = db.events
    .filter((event) => event.taskId === task.id)
    .sort((a, b) => b.at.localeCompare(a.at));

  return (
    <div className="mx-auto max-w-md">
      <p className="font-mono text-[12px] text-muted">
        {readOnly ? 'Louis, tampilan atasan' : 'Louis, satu tugas'}
      </p>

      <h1 className="mt-2 text-[26px] font-semibold leading-[1.2] tracking-[-0.01em]">
        {task.title}
      </h1>

      <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[13px]">
        <StatusText tone={due.tone}>{due.label}</StatusText>
        <span className="text-muted">{statusWord(task)}</span>
        {due.date ? (
          <span className="font-mono text-[12px] text-muted tnum">tenggat {due.date}</span>
        ) : null}
      </div>

      <p className="mt-2 text-[13px] text-muted">Pemilik: {task.ownerName}</p>

      {task.quote ? (
        <blockquote className="mt-5 rounded-md border border-line bg-surface px-4 py-3 font-mono text-[13px] leading-[1.7] text-muted">
          {task.quote}
        </blockquote>
      ) : null}

      {readOnly ? (
        <p className="mt-5 border-l-2 border-line bg-surface px-4 py-3 text-sm text-muted">
          Tautan ini hanya untuk melihat. Hanya pemilik tugas yang bisa menandai selesai, terhambat,
          atau meminta perpanjangan.
        </p>
      ) : (
        <>
          {ok ? (
            <p role="status" className="mt-5 border-l-2 border-brand bg-surface px-4 py-3 text-sm">
              Tersimpan. Pengelola rapat melihat perubahan ini.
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

          <form action={submitTaskStatusAction} className="mt-6 space-y-3">
            <input type="hidden" name="token" value={token} />
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-muted">Bukti atau catatan</span>
              <textarea
                name="evidence"
                rows={3}
                aria-describedby="member-task-rules"
                placeholder="Tautan hasil kerja, atau alasan bila terhambat"
                className="w-full rounded-md border border-line bg-surface px-3 py-2.5 text-sm leading-relaxed transition-colors hover:border-ink/25"
              />
            </label>
            <div className="grid gap-2">
              <SubmitButton
                name="action"
                value="done"
                label="Selesai"
                pendingLabel="Menyimpan..."
                className={`${btnPrimary} h-11 w-full`}
              />
              <SubmitButton
                name="action"
                value="blocked"
                label="Terhambat"
                pendingLabel="Menyimpan..."
                className={`${btnSecondary} h-11 w-full`}
              />
            </div>

            <div className="border-t border-line pt-3">
              <label htmlFor="extension-days" className="mb-1.5 block text-[13px] text-muted">
                Minta perpanjangan tenggat (1 sampai 7 hari)
              </label>
              <div className="flex items-center gap-2">
                <select
                  id="extension-days"
                  name="days"
                  defaultValue="3"
                  className={cx(inputCls, 'h-11 shrink-0 font-mono text-[13px]')}
                >
                  {EXTENSION_DAYS.map((day) => (
                    <option key={day} value={String(day)}>
                      +{day} hari
                    </option>
                  ))}
                </select>
                <SubmitButton
                  name="action"
                  value="extension"
                  label="Ajukan perpanjangan"
                  pendingLabel="Mengirim permintaan..."
                  className={cx(btnSecondary, 'h-11 flex-1')}
                />
              </div>
            </div>
            <p id="member-task-rules" className="text-[13px] leading-relaxed text-muted">
              Hanya pemilik tugas yang bisa menutup, dan hanya dengan bukti. Permintaan perpanjangan
              menunggu persetujuan, tidak langsung mengubah tenggat.
            </p>
          </form>
        </>
      )}

      <Section className="mt-8">
        <SectionHead title="Riwayat" />
        <ol>
          {events.map((event) => (
            <li key={event.id} className="border-t border-line/70 py-3 text-[13px]">
              <div className="flex flex-wrap items-baseline gap-x-3">
                <span className="font-mono text-[12px] text-muted tnum">
                  {fmtDateTime(event.at)}
                </span>
                <span className="font-medium">{event.actor}</span>
              </div>
              <p className="mt-0.5 leading-relaxed text-muted">{event.note}</p>
            </li>
          ))}
        </ol>
      </Section>
    </div>
  );
}
