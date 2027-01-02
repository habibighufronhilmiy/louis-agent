import Link from 'next/link';
import {
  Empty,
  Initials,
  PageTitle,
  Section,
  SectionHead,
  StatusText,
  btnSecondary,
  cx,
} from '@/components/ui';
import { filterMyTasks } from '@/features/auth/view';
import { memberLink } from '@/features/tasks/member-link';
import { byDue, dueInfo, isOpen, isOverdue } from '@/features/tasks/view';
import { getDb } from '@/lib/db';
import { fmtDate } from '@/lib/format';
import { requirePageSession } from '@/lib/guards';
import { DEFAULT_WORKSPACE_ID } from '@/lib/tenancy';

export const dynamic = 'force-dynamic';

const FILTERS = [
  { key: 'open', label: 'Terbuka' },
  { key: 'overdue', label: 'Lewat tenggat' },
  { key: 'done', label: 'Selesai' },
  { key: 'all', label: 'Semua' },
];

export default async function MyTasksPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status = 'open' } = await searchParams;
  const session = await requirePageSession('/tasks/mine');
  const db = await getDb(session.workspaceId ?? DEFAULT_WORKSPACE_ID);
  const now = new Date();
  const mine = filterMyTasks(db.tasks, session);
  const rows = mine
    .filter((task) => {
      if (status === 'open') return isOpen(task);
      if (status === 'overdue') return isOverdue(task, now);
      if (status === 'done') return task.status === 'done';
      return true;
    })
    .sort(byDue);

  const roleLabel = session.role === 'pm' ? 'PM' : 'Anggota';

  return (
    <div>
      <PageTitle
        meta={
          <>
            Menampilkan tugas milik <span className="font-medium text-ink">{session.name}</span> (
            <span className="font-mono text-[13px]">{session.email}</span>, {roleLabel}
            {session.isDemo ? ', mode demo' : ''}).
          </>
        }
      >
        Tugas saya.
      </PageTitle>

      {!session.id ? (
        <Section className="mt-8 pt-6">
          <div className="border-l-2 border-brand bg-surface px-4 py-3.5 text-sm leading-relaxed">
            <p className="font-medium text-ink">Email belum terdaftar di direktori Tim.</p>
            <p className="mt-1 text-muted">
              Minta PM menambahkan{' '}
              <span className="font-mono text-[13px] text-ink">{session.email}</span> di halaman
              Tim agar tugasmu muncul di sini.
            </p>
          </div>
          <div className="mt-5">
            <Link href="/tasks" className={cx(btnSecondary, 'min-h-11')}>
              Lihat semua tugas tim
            </Link>
          </div>
        </Section>
      ) : (
        <>
          <nav aria-label="Filter tugas saya" className="mt-8 flex flex-wrap gap-5 border-b border-line">
            {FILTERS.map((filter) => (
              <Link
                key={filter.key}
                href={`/tasks/mine?status=${filter.key}`}
                aria-current={status === filter.key ? 'page' : undefined}
                className={cx(
                  '-mb-px border-b-2 pb-2 text-[13px] transition-colors',
                  status === filter.key
                    ? 'border-brand text-ink'
                    : 'border-transparent text-muted hover:text-ink'
                )}
              >
                {filter.label}
              </Link>
            ))}
          </nav>

          <Section className="border-t-0">
            <SectionHead
              title={`${rows.length} tugas`}
              hint="urut dari tenggat terdekat"
              action={
                <Link href="/tasks" className="text-[13px] text-brand hover:underline">
                  Lihat semua tugas
                </Link>
              }
            />
            {rows.length === 0 ? (
              <Empty>Tidak ada tugas untuk akunmu pada filter ini.</Empty>
            ) : (
              <ul>
                {rows.map((task) => {
                  const due = dueInfo(task, now);
                  const link = memberLink(task);
                  return (
                    <li
                      key={task.id}
                      className="flex items-start gap-3 border-t border-line/70 py-3.5"
                    >
                      <Initials name={task.ownerName} />
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-medium">{task.title}</p>
                        <p className="mt-0.5 text-[13px] text-muted">
                          {task.ownerName}
                          {task.reminderCount > 0 ? `, ${task.reminderCount} pengingat` : ''}
                          {task.recurring ? ', berulang' : ''}
                        </p>
                        {task.evidence ? (
                          <p className="mt-1 break-words font-mono text-[12px] text-muted">
                            Bukti: {task.evidence}
                          </p>
                        ) : null}
                        {link ? (
                          <Link
                            href={link}
                            aria-label={`Perbarui status untuk ${task.title}`}
                            className="mt-1 inline-flex min-h-11 items-center text-[13px] font-medium text-brand hover:underline"
                          >
                            Perbarui status tugas
                          </Link>
                        ) : null}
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
            )}
          </Section>
        </>
      )}

      {db.meetings.length > 0 ? (
        <Section className="mt-10">
          <SectionHead
            title="Rapat workspace"
            hint="semua anggota bisa mencatat isi rapat langsung dari browser"
          />
          <ul>
            {db.meetings.map((meeting) => (
              <li
                key={meeting.id}
                className="flex flex-wrap items-center gap-3 border-t border-line/70 py-3.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-medium">{meeting.title}</p>
                  <p className="mt-0.5 text-[13px] text-muted">
                    {fmtDate(meeting.date)} ·{' '}
                    {meeting.summary
                      ? 'sudah ada ringkasan'
                      : meeting.transcript
                        ? 'sudah ada transkrip'
                        : 'belum ada catatan'}
                  </p>
                </div>
                <Link
                  href={`/meetings/${meeting.id}/catat`}
                  className={cx(btnSecondary, 'min-h-11 shrink-0')}
                >
                  {meeting.transcript ? 'Buka catatan' : 'Catat rapat'}
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </div>
  );
}
