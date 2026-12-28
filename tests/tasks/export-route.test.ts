import { beforeEach, describe, expect, it, vi } from 'vitest';
import { csvCell } from '@/features/tasks/export';
import { defaultSeed } from '@/lib/seed';
import type { Db } from '@/lib/types';

let memoryDb: Db;

vi.mock('@/lib/db', () => ({
  getDb: async () => memoryDb,
}));

const { GET } = await import('@/app/tasks/export/route');

describe('GET /tasks/export and CSV escaping edge cases (F2)', () => {
  beforeEach(() => {
    memoryDb = structuredClone(defaultSeed());
  });

  it('returns CSV download headers and UTF-8 BOM for default open filter', async () => {
    const res = await GET(new Request('http://localhost:3000/tasks/export'));
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('text/csv; charset=utf-8');
    expect(res.headers.get('Content-Disposition')).toBe('attachment; filename="tugas-louis.csv"');
    expect(res.headers.get('Cache-Control')).toBe('no-store');

    const bytes = new Uint8Array(await res.arrayBuffer());
    expect(Array.from(bytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
    const text = new TextDecoder('utf-8').decode(bytes);
    expect(text).toContain('ID,Judul,Pemilik,Status,Tenggat,Prioritas,Rapat,Pengingat,Berulang,Bukti,Kutipan');
    // Seeded done task t_08 should not appear in default open filter
    expect(text).not.toContain('t_08,');
  });

  it('supports status=done, status=overdue, filter=all, and rejects unknown filters with 400', async () => {
    const doneRes = await GET(new Request('http://localhost:3000/tasks/export?status=done'));
    expect(doneRes.status).toBe(200);
    const doneCsv = await doneRes.text();
    expect(doneCsv).toContain('t_08,');
    expect(doneCsv).not.toContain('t_01,');

    const overdueRes = await GET(new Request('http://localhost:3000/tasks/export?status=overdue'));
    expect(overdueRes.status).toBe(200);
    const overdueCsv = await overdueRes.text();
    expect(overdueCsv).toContain('t_01,');

    const allRes = await GET(new Request('http://localhost:3000/tasks/export?filter=all'));
    expect(allRes.status).toBe(200);
    const allCsv = await allRes.text();
    expect(allCsv).toContain('t_08,');
    expect(allCsv).toContain('t_01,');

    const badRes = await GET(new Request('http://localhost:3000/tasks/export?status=unknown'));
    expect(badRes.status).toBe(400);
  });

  it('escapes CRLF, leading tab/CR formula prefixes, and falls back to meetingId when meeting is missing', async () => {
    expect(csvCell('\t=1+1')).toBe("'\t=1+1");
    expect(csvCell('\r+2+2')).toBe(`"'\r+2+2"`);
    expect(csvCell('A\r\n"B",C')).toBe('"A\r\n""B"",C"');

    memoryDb.tasks[0].meetingId = 'm_deleted';
    const res = await GET(new Request('http://localhost:3000/tasks/export?status=open'));
    const csv = await res.text();
    expect(csv).toContain(',m_deleted,');
  });
});
