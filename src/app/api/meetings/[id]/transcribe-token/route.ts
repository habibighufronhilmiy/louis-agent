import { NextResponse } from 'next/server';
import { buildAuthTokenBody, buildTranscribeSetup } from '@/features/meetings/transcribe';
import { getDb } from '@/lib/db';
import { env } from '@/lib/env';
import { getSession } from '@/lib/session';
import { DEFAULT_WORKSPACE_ID } from '@/lib/tenancy';

export const dynamic = 'force-dynamic';

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session?.workspaceId || !session.active) {
    return NextResponse.json({ error: 'Masuk untuk mencatat rapat' }, { status: 401 });
  }
  if (!env.geminiKey) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY belum diatur' },
      { status: 503 }
    );
  }

  const { id } = await params;
  const db = await getDb(session.workspaceId ?? DEFAULT_WORKSPACE_ID);
  const meeting = db.meetings.find((m) => m.id === id);
  if (!meeting) {
    return NextResponse.json({ error: 'Rapat tidak ditemukan' }, { status: 404 });
  }

  const vocabulary = db.people.filter((p) => p.active).map((p) => p.name);
  const setup = buildTranscribeSetup(env.geminiTranscribeModel, vocabulary);

  try {
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/auth_tokens', {
      method: 'POST',
      headers: { 'x-goog-api-key': env.geminiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(buildAuthTokenBody(env.geminiTranscribeModel, vocabulary)),
      signal: AbortSignal.timeout(10_000),
    });
    const data = (await response.json()) as { name?: string; error?: { message?: string } };
    if (!response.ok || !data.name) {
      console.error('[transcribe] gagal membuat token:', data.error?.message ?? response.status);
      return NextResponse.json({ error: 'Token transkripsi gagal dibuat' }, { status: 502 });
    }
    return NextResponse.json({ token: data.name, setup });
  } catch (error) {
    console.error('[transcribe] token error:', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'Layanan transkripsi tidak dapat dihubungi' }, { status: 502 });
  }
}
