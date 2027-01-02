import { runChase } from '@/features/agent/chase';
import { runWeeklyDigest } from '@/features/agent/digest';
import { authorizeCron } from '@/lib/cron-auth';
import { getDb, mutate } from '@/lib/db';
import { env } from '@/lib/env';

export const dynamic = 'force-dynamic';

async function handle(request: Request): Promise<Response> {
  const auth = authorizeCron(request.headers, {
    secret: env.cronSecret,
    isProduction: process.env.NODE_ENV === 'production',
  });
  if (!auth.ok) {
    return new Response(auth.message, { status: auth.status });
  }
  const summary = await mutate((db) => runChase(db));
  const db = await getDb();
  const digest = await runWeeklyDigest(db);
  return Response.json({ ...summary, digest });
}

export async function GET(request: Request): Promise<Response> {
  return handle(request);
}

export async function POST(request: Request): Promise<Response> {
  return handle(request);
}
