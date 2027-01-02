import { filterExportTasks, tasksToCsv } from '@/features/tasks/export';
import { getDb } from '@/lib/db';
import { getSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const rawFilter = searchParams.get('status') ?? searchParams.get('filter');

  const session = await getSession();
  if (!session || !session.workspaceId || session.role !== 'pm') {
    return new Response('Butuh login PM', { status: 401 });
  }
  const db = await getDb(session.workspaceId);
  const filtered = filterExportTasks(db.tasks, rawFilter);
  if (!filtered.ok) {
    return new Response(filtered.error, { status: 400 });
  }

  const csv = tasksToCsv(filtered.tasks, db.meetings);
  return new Response(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="tugas-louis.csv"',
      'Cache-Control': 'no-store',
    },
  });
}
