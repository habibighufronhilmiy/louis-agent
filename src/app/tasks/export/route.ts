import { tasksToCsv } from '@/features/tasks/export';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const db = await getDb();
  const csv = tasksToCsv(db.tasks, db.people);
  return new Response(`\uFEFF${csv}`, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': 'attachment; filename="tugas-louis.csv"',
      'cache-control': 'no-store',
    },
  });
}
