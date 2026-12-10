import { describe, expect, it } from 'vitest';
import {
  daysBetweenDates,
  decide,
  POLICY,
  wibDate,
  wibHour,
  withinWorkHours,
} from '@/features/agent/policy';
import type { Task } from '@/lib/types';

function task(overrides: Partial<Task> = {}): Task {
  return {
    id: 't1',
    meetingId: 'm1',
    title: 'Kirim revisi copy',
    ownerId: 'p1',
    ownerName: 'Rani',
    dueDate: '2026-12-07',
    priority: 2,
    quote: 'Saya kirim revisi copy paling lambat Jumat.',
    confidence: 0.8,
    status: 'assigned',
    recurring: false,
    evidence: null,
    reminderCount: 0,
    lastNudgeAt: null,
    escalatedAt: null,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  };
}

// 05:00 UTC = 12:00 WIB, jadi tanggal dan jam kerja stabil di mesin mana pun.
const noon = (date: string) => new Date(`${date}T05:00:00Z`);

describe('jam dan tanggal WIB', () => {
  it('membaca jam Jakarta, bukan jam server', () => {
    expect(wibHour(new Date('2026-12-07T02:00:00Z'))).toBe(9);
    expect(wibHour(new Date('2026-12-07T10:00:00Z'))).toBe(17);
    expect(wibDate(new Date('2026-12-07T16:00:00Z'))).toBe('2026-12-07');
    expect(wibDate(new Date('2026-12-07T17:30:00Z'))).toBe('2026-12-08');
  });

  it('menghitung selisih hari kalender', () => {
    expect(daysBetweenDates('2026-12-07', '2026-12-10')).toBe(3);
    expect(daysBetweenDates('2026-12-07', '2026-12-06')).toBe(-1);
    expect(daysBetweenDates('2026-12-31', '2027-01-01')).toBe(1);
  });

  it('hanya mengirim di dalam jam kerja WIB', () => {
    expect(withinWorkHours(new Date('2026-12-07T01:59:00Z'), POLICY)).toBe(false);
    expect(withinWorkHours(new Date('2026-12-07T02:00:00Z'), POLICY)).toBe(true);
    expect(withinWorkHours(new Date('2026-12-07T09:59:00Z'), POLICY)).toBe(true);
    expect(withinWorkHours(new Date('2026-12-07T10:00:00Z'), POLICY)).toBe(false);
  });
});

describe('decide', () => {
  it('mengingatkan sekali saat tenggat besok', () => {
    expect(decide(task(), { now: noon('2026-12-06'), nudgesLastWeek: 0 })?.kind).toBe('nudge');
  });

  it('mengingatkan saat tenggat baru lewat dan belum pernah diingatkan', () => {
    expect(decide(task(), { now: noon('2026-12-08'), nudgesLastWeek: 0 })?.kind).toBe('nudge');
  });

  it('mengusulkan eskalasi setelah lewat dua hari dan sudah diingatkan', () => {
    const decision = decide(task({ reminderCount: 1 }), {
      now: noon('2026-12-10'),
      nudgesLastWeek: 1,
    });
    expect(decision?.kind).toBe('escalate');
  });

  it('tidak mengusulkan apa pun saat batas pengingat mingguan tercapai', () => {
    expect(
      decide(task({ reminderCount: 1 }), { now: noon('2026-12-10'), nudgesLastWeek: 2 })
    ).toBeNull();
  });

  it('menghormati status yang sudah selesai, dibuang, atau masih draft', () => {
    const now = noon('2026-12-20');
    for (const status of ['done', 'dropped', 'draft', 'escalated'] as const) {
      expect(decide(task({ status }), { now, nudgesLastWeek: 0 })).toBeNull();
    }
  });

  it('menaikkan tugas yang dilaporkan terhambat ke manusia, bukan menagih lagi', () => {
    expect(
      decide(task({ status: 'blocked' }), { now: noon('2026-12-06'), nudgesLastWeek: 0 })?.kind
    ).toBe('escalate');
  });

  it('mengingatkan tugas tanpa tenggat setelah tiga hari', () => {
    const decision = decide(task({ dueDate: null, createdAt: '2026-12-01T10:00:00.000Z' }), {
      now: noon('2026-12-10'),
      nudgesLastWeek: 0,
    });
    expect(decision?.kind).toBe('nudge');
  });
});
