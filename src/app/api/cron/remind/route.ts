import { runChase } from '@/features/agent/chase';
import { mutate } from '@/lib/db';
import { env } from '@/lib/env';

export const dynamic = 'force-dynamic';

async function handle(request: Request): Promise<Response> {
  if (env.cronSecret && request.headers.get('x-cron-secret') !== env.cronSecret) {
    return new Response('unauthorized', { status: 401 });
  }
  const summary = await mutate((db) => runChase(db));
  return Response.json(summary);
}

export async function GET(request: Request): Promise<Response> {
  return handle(request);
}

export async function POST(request: Request): Promise<Response> {
  return handle(request);
}
