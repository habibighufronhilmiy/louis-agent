import { runChase } from '@/features/agent/chase';
import { runWeeklyDigest } from '@/features/agent/digest';
import { authorizeCron } from '@/lib/cron-auth';
import { getDb, mutate } from '@/lib/db';
import { env } from '@/lib/env';
import { workspaceIdsIn } from '@/lib/tenancy';

export const dynamic = 'force-dynamic';

async function handle(request: Request): Promise<Response> {
  const auth = authorizeCron(request.headers, {
    secret: env.cronSecret,
    isProduction: process.env.NODE_ENV === 'production',
  });
  if (!auth.ok) {
    return new Response(auth.message, { status: auth.status });
  }

  const raw = await getDb();
  const workspaceIds = workspaceIdsIn(raw);
  let proposed = 0;
  const details: string[] = [];
  const skippedReasons: string[] = [];
  const digests: Array<Record<string, unknown>> = [];

  for (const workspaceId of workspaceIds) {
    const summary = await mutate((db) => runChase(db), workspaceId);
    proposed += summary.proposed;
    for (const detail of summary.details) details.push(`[${workspaceId}] ${detail}`);
    if (summary.skipped) skippedReasons.push(summary.skipped);
    const scoped = await getDb(workspaceId);
    const digest = await runWeeklyDigest(scoped, { workspaceId });
    digests.push({ workspaceId, ...digest });
  }

  return Response.json({
    proposed,
    skipped: skippedReasons.length === workspaceIds.length ? (skippedReasons[0] ?? '') : '',
    details,
    digests,
  });
}

export async function GET(request: Request): Promise<Response> {
  return handle(request);
}

export async function POST(request: Request): Promise<Response> {
  return handle(request);
}
