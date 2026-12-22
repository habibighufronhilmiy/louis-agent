import { describe, expect, it } from 'vitest';
import { csvCell, filterExportTasks, tasksToCsv } from '@/features/tasks/export';
import { defaultSeed } from '@/lib/seed';

describe('tasks CSV export (B6)', () => {
  it('escapes commas, quotes, newlines, and nullish values', () => {
    expect(csvCell(null)).toBe('');
    expect(csvCell(undefined)).toBe('');
    expect(csvCell('Biasa')).toBe('Biasa');
    expect(csvCell('Satu, dua')).toBe('"Satu, dua"');
    expect(csvCell('Kata "penting"')).toBe('"Kata ""penting"""');
    expect(csvCell('Baris 1\nBaris 2')).toBe('"Baris 1\nBaris 2"');
  });

  it('neutralizes formula injection prefixes', () => {
    expect(csvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(csvCell('+cmd|calc')).toBe("'+cmd|calc");
    expect(csvCell('-1+1')).toBe("'-1+1");
    expect(csvCell('@SUM(1,2)')).toBe(`"'@SUM(1,2)"`);
  });

  it('builds UTF-8 BOM CSV with headers, meeting titles, and escaped task fields', () => {
    const db = structuredClone(defaultSeed());
    const first = db.tasks[0];
    first.title = 'Kirim "revisi", segera';
    first.quote = 'Saya kirim\nsekarang juga.';

    const csv = tasksToCsv([first], db.meetings);
    expect(csv.startsWith('\uFEFF')).toBe(true);

    const lines = csv.slice(1).split('\r\n');
    expect(lines[0]).toBe('ID,Judul,Pemilik,Status,Tenggat,Prioritas,Rapat,Pengingat,Berulang,Bukti,Kutipan');

    const body = lines.slice(1).join('\r\n');
    expect(body).toContain('"Kirim ""revisi"", segera"');
    expect(body).toContain('"Saya kirim\nsekarang juga."');
    const meeting = db.meetings.find((m) => m.id === first.meetingId)!;
    expect(body).toContain(meeting.title);
  });

  it('defaults to open tasks, excludes draft/dropped, and rejects unknown filter values', () => {
    const db = structuredClone(defaultSeed());
    const openOnly = filterExportTasks(db.tasks, null);
    expect(openOnly.ok).toBe(true);
    if (openOnly.ok) {
      expect(openOnly.tasks.every((t) => !['draft', 'dropped', 'done'].includes(t.status))).toBe(true);
    }

    const allVisible = filterExportTasks(db.tasks, 'all');
    expect(allVisible.ok).toBe(true);
    if (allVisible.ok) {
      expect(allVisible.tasks.some((t) => t.status === 'done')).toBe(true);
      expect(allVisible.tasks.every((t) => t.status !== 'draft' && t.status !== 'dropped')).toBe(true);
    }

    const invalid = filterExportTasks(db.tasks, 'active');
    expect(invalid.ok).toBe(false);
  });
});
