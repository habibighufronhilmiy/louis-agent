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
import { memberLink } from '@/features/tasks/member-link';
import { byDue, dueInfo, isOpen, isOverdue } from '@/features/tasks/view';
import { getDb } from '@/lib/db';
import { requirePagePm } from '@/lib/guards';
import { DEFAULT_WORKSPACE_ID } from '@/lib/tenancy';

export const dynamic = 'force-dynamic';

const FILTERS = [
  { key: 'all', label: 'Semua' },
  { key: 'open', label: 'Terbuka' },
  { key: 'overdue', label: 'Lewat tenggat' },
  { key: 'done', label: 'Selesai' },
];

const EXPORT_FILTERS = new Set(['all', 'open', 'overdue', 'done']);

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status = 'open' } = await searchParams;
  const session = await requirePagePm('/tasks');
  const db = await getDb(session.workspaceId ?? DEFAULT_WORKSPACE_ID);
  const now = new Date();

  const rows = db.tasks
    .filter((task) => task.status !== 'draft' && task.status !== 'dropped')
    .filter((task) => {
      if (status === 'open') return isOpen(task);
      if (status === 'overdue') return isOverdue(task, now);
      if (status === 'done') return task.status === 'done';
      return true;
    })
    .sort(byDue);

  return (
    <div>
      <PageTitle meta="Status berubah karena tindakan manusia: disetujui, diingatkan, dieskalasi, atau ditutup pemiliknya dengan bukti.">
        Semua yang pernah dijanjikan.
      </PageTitle>

      <nav aria-label="Filter tugas" className="mt-8 flex flex-wrap gap-5 border-b border-line">
        {FILTERS.map((filter) => (
          <Link
            key={filter.key}
            href={`/tasks?status=${filter.key}`}
            aria-current={status === filter.key ? 'page' : undefined}
            className={cx(
              '-mb-px inline-flex min-h-11 items-center border-b-2 text-[13px] transition-colors',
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
            <a
              href={`/tasks/export?status=${EXPORT_FILTERS.has(status) ? status : 'all'}`}
              download="tugas-louis.csv"
              className={cx(btnSecondary, 'min-h-11')}
            >
              Unduh CSV
            </a>
          }
        />
        {rows.length === 0 ? (
          <Empty>Tidak ada tugas pada filter ini.</Empty>
        ) : (
          <ul>
            {rows.map((task) => {
              const due = dueInfo(task, now);
              const link = memberLink(task);
              return (
                <li key={task.id} className="flex items-start gap-3 border-t border-line/70 py-3.5">
                  <Initials name={task.ownerName} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-medium">
                      <Link
                        href={`/tasks/${task.id}`}
                        className="transition-colors hover:text-brand"
                      >
                        {task.title}
                      </Link>
                    </p>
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
                        aria-label={`Buka tautan anggota untuk ${task.title}`}
                        className="mt-1 inline-flex min-h-11 items-center text-[13px] font-medium text-brand hover:underline"
                      >
                        Buka tautan anggota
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
    </div>
  );
}
