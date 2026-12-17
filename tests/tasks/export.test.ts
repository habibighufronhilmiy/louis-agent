import { describe, expect, it } from 'vitest';
import { csvCell, tasksToCsv } from '@/features/tasks/export';
import type { Task } from '@/lib/types';

describe('csv export', () => {
  it('escapes quotes, commas, and newlines', () => {
    expect(csvCell('biasa')).toBe('biasa');
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('kata "kutip"')).toBe('"kata ""kutip"""');
    expect(csvCell('baris1\nbaris2')).toBe('"baris1\nbaris2"');
    expect(csvCell(null)).toBe('');
  });

  it('writes a header and one row per task with owner email', () => {
    const task: Task = {
      id: 't1',
      meetingId: 'm1',
      title: 'Kirim, revisi',
      ownerId: 'p1',
      ownerName: 'Rani',
      dueDate: '2026-12-20',
      priority: 2,
      quote: 'Saya "kirim" revisi.',
      confidence: 0.9,
      status: 'assigned',
      recurring: false,
      evidence: null,
      reminderCount: 0,
      lastNudgeAt: null,
      escalatedAt: null,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    };
    const csv = tasksToCsv([task], [
      { id: 'p1', name: 'Rani', email: 'rani@studio.test', managerId: null },
    ]);
    const lines = csv.split('\r\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain('email_pemilik');
    expect(lines[1]).toContain('"Kirim, revisi"');
    expect(lines[1]).toContain('rani@studio.test');
    expect(lines[1]).toContain('"Saya ""kirim"" revisi."');
  });
});
