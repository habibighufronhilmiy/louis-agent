import { tasksToCsv } from '@/features/tasks/export';
import { isOpen, isOverdue } from '@/features/tasks/view';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const filter = searchParams.get('filter') ?? 'active';

  const db = await getDb();
  const nonDraft = db.tasks.filter((t) => t.status !== 'draft');

  const tasks =
    filter === 'all'
      ? nonDraft
      : filter === 'open'
        ? nonDraft.filter(isOpen)
        : filter === 'overdue'
          ? nonDraft.filter((t) => isOverdue(t))
          : filter === 'done'
            ? nonDraft.filter((t) => t.status === 'done')
            : nonDraft;

  const csv = tasksToCsv(tasks, db.meetings);
  return new Response(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="tugas-louis.csv"',
      'Cache-Control': 'no-store',
    },
  });
}

