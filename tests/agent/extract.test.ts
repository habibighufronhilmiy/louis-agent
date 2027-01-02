import { describe, expect, it } from 'vitest';
import { runExtraction, similarity } from '@/features/agent/extract';
import type { Meeting, Person, Task } from '@/lib/types';

describe('similarity', () => {
  it('mengenali tugas berulang yang mirip', () => {
    expect(
      similarity('Update invoice klien Nusa bulan ini', 'Update invoice klien Nusa Retail')
    ).toBeGreaterThanOrEqual(0.6);
  });

  it('memisahkan tugas yang berbeda', () => {
    expect(similarity('Kirim revisi copy landing page', 'Rapikan dokumentasi handover')).toBeLessThan(
      0.3
    );
  });

  it('aman untuk teks pendek atau kosong', () => {
    expect(similarity('', 'apa saja')).toBe(0);
    expect(similarity('a b', 'a b')).toBe(0);
  });
});

const meeting: Meeting = {
  id: 'm_test',
  title: 'Weekly klien',
  date: '2026-12-07',
  transcript: `Dinda: Sinta, tolong konfirmasi jadwal shooting ke vendor besok ya.
Bagas: Saya siapkan sisanya minggu depan, tapi butuh konfirmasi jadwal shooting dulu.
Dinda: Rani, invoice klien Nusa tolong di-update sebelum akhir bulan.`,
  status: 'drafted',
  trace: [],
  createdAt: '2026-12-07T03:00:00.000Z',
};

const people: Person[] = [
  { id: 'p_dinda', name: 'Dinda Pratiwi', email: 'd@test', managerId: null, role: 'pm', active: true },
  { id: 'p_rani', name: 'Rani Kusuma', email: 'r@test', managerId: 'p_dinda', role: 'member', active: true },
  { id: 'p_bagas', name: 'Bagas Nugroho', email: 'b@test', managerId: 'p_dinda', role: 'member', active: true },
  { id: 'p_sinta', name: 'Sinta Maharani', email: 's@test', managerId: 'p_dinda', role: 'member', active: true },
];

const openTask: Task = {
  id: 't_old',
  meetingId: 'm_old',
  title: 'Konfirmasi jadwal shooting ke vendor',
  ownerId: 'p_sinta',
  ownerName: 'Sinta Maharani',
  dueDate: '2026-12-01',
  priority: 2,
  quote: 'konfirmasi jadwal shooting ke vendor',
  confidence: 0.8,
  status: 'assigned',
  recurring: false,
  evidence: null,
  reminderCount: 0,
  lastNudgeAt: null,
  escalatedAt: null,
  createdAt: '2026-12-01T03:00:00.000Z',
  updatedAt: '2026-12-01T03:00:00.000Z',
};

describe('runExtraction', () => {
  it('menghasilkan draft dengan pemilik dan kutipan yang sah', async () => {
    const result = await runExtraction({
      meeting,
      people,
      openTasks: [openTask],
      today: new Date(2026, 11, 7),
    });

    expect(result.drafts).toHaveLength(3);
    expect(result.drafts.map((d) => d.ownerName)).toEqual([
      'Sinta Maharani',
      'Bagas Nugroho',
      'Rani Kusuma',
    ]);
    expect(result.drafts[0].dueDate).toBe('2026-12-08');
    expect(result.drafts[0].quote).toContain('konfirmasi jadwal shooting');
    expect(result.drafts[0].recurring).toBe(true);
  });

  it('mencatat setiap tool ke trace', async () => {
    const result = await runExtraction({
      meeting,
      people,
      openTasks: [],
      today: new Date(2026, 11, 7),
    });

    expect(result.trace.map((step) => step.tool)).toEqual([
      'transcript.extract_tasks',
      'people.search',
      'calendar.check',
      'tasks.similar',
    ]);
  });

  it('menandai tenggat yang sudah lampau', async () => {
    const result = await runExtraction({
      meeting: { ...meeting, transcript: 'Dinda: Rani, tolong kirim proposal tanggal 1 Desember ya.' },
      people,
      openTasks: [],
      today: new Date(2026, 11, 7),
    });

    expect(result.drafts[0].dueDate).toBe('2026-12-01');
    expect(result.drafts[0].note).toContain('sudah lewat');
    expect(result.drafts[0].confidence).toBeLessThan(0.7);
  });
});
