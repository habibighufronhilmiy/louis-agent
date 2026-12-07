import Link from 'next/link';
import { Card, Chip, Empty, SectionTitle } from '@/components/ui';
import { byDue, isOpen, isOverdue } from '@/features/tasks/view';
import { getDb } from '@/lib/db';
import { fmtDate, STATUS_LABEL } from '@/lib/format';

export const dynamic = 'force-dynamic';

const FILTERS = [
  { key: 'all', label: 'Semua' },
  { key: 'open', label: 'Terbuka' },
  { key: 'overdue', label: 'Lewat tenggat' },
  { key: 'done', label: 'Selesai' },
];

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status = 'open' } = await searchParams;
  const db = await getDb();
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
    <div className="space-y-6">
      <header className="max-w-2xl">
        <p className="text-xs uppercase tracking-[0.18em] text-muted">Tugas</p>
        <h1 className="mt-2 font-serif text-3xl leading-tight">Semua yang pernah dijanjikan</h1>
        <p className="mt-3 text-sm text-muted">
          Status berubah karena aksi manusia: disetujui, diingatkan, dieskalasi, atau ditutup
          pemiliknya dengan bukti.
        </p>
      </header>

      <div className="flex flex-wrap gap-2 text-sm">
        {FILTERS.map((filter) => (
          <Link
            key={filter.key}
            href={`/tasks?status=${filter.key}`}
            className={`rounded-full border px-3 py-1 transition-colors ${
              status === filter.key
                ? 'border-accent/25 bg-accent-soft text-accent'
                : 'border-line bg-surface text-muted hover:text-ink'
            }`}
          >
            {filter.label}
          </Link>
        ))}
      </div>

      <Card>
        <SectionTitle title={`${rows.length} tugas`} hint="Diurutkan dari tenggat paling dekat" />
        {rows.length === 0 ? (
          <Empty>Tidak ada tugas pada filter ini.</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {rows.map((task) => (
              <li key={task.id} className="flex flex-wrap items-start gap-3 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{task.title}</p>
                  <p className="mt-1 text-xs text-muted">
                    {task.ownerName} · tenggat {fmtDate(task.dueDate)}
                    {task.reminderCount > 0 ? ` · ${task.reminderCount} pengingat` : ''}
                    {task.recurring ? ' · berulang' : ''}
                  </p>
                  {task.evidence ? (
                    <p className="mt-1 break-words text-xs text-muted">Bukti: {task.evidence}</p>
                  ) : null}
                </div>
                <Chip tone={isOverdue(task, now) ? 'warn' : task.status === 'done' ? 'neutral' : 'accent'}>
                  {STATUS_LABEL[task.status]}
                </Chip>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
