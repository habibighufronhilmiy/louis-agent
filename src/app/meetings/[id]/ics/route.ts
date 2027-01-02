import { buildIcs } from '@/features/meetings/online';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const { id } = await params;
  const db = await getDb();
  const meeting = db.meetings.find((m) => m.id === id);
  if (!meeting || !meeting.meetingUrl || !meeting.startTime) {
    return new Response('Rapat online tidak ditemukan', { status: 404 });
  }

  return new Response(buildIcs(meeting), {
    status: 200,
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="rapat-${meeting.id}.ics"`,
      'Cache-Control': 'no-store',
    },
  });
}
