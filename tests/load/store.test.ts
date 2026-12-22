import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runChase } from '@/features/agent/chase';
import type { Store } from '@/lib/db/types';
import type { Db, Person, Task, TaskEvent } from '@/lib/types';

const TASK_COUNT = 50;
const EVENT_COUNT = 200;
const EVENTS_PER_TASK = EVENT_COUNT / TASK_COUNT;
const WORK_HOUR = new Date('2026-12-08T09:30:00Z');

let dir = '';
let store: Store;

function iso(offsetDays: number, hour = 9): string {
  const date = new Date(2026, 11, 8, hour, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString();
}

function dateOnly(offsetDays: number): string {
  const date = new Date(2026, 11, 8, 12, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function makeLoadDb(): Db {
  const people: Person[] = Array.from({ length: 5 }, (_, index) => ({
    id: `p_load_${index}`,
    name: `Owner ${index}`,
    email: `owner${index}@load.test`,
    managerId: null,
    role: 'member',
    active: true,
  }));

  const tasks: Task[] = Array.from({ length: TASK_COUNT }, (_, index) => {
    const owner = people[index % people.length];
    const overdue = index % 2 === 0;
    return {
      id: `t_load_${index}`,
      meetingId: 'm_load',
      title: `Load task ${index}`,
      ownerId: owner.id,
      ownerName: owner.name,
      dueDate: dateOnly(overdue ? -1 : 5),
      priority: 2,
      quote: `Saya mengerjakan tugas beban nomor ${index} minggu ini.`,
      confidence: 0.8,
      status: 'assigned',
      recurring: false,
      evidence: null,
      reminderCount: 0,
      lastNudgeAt: null,
      escalatedAt: null,
      createdAt: iso(-10),
      updatedAt: iso(-10),
    };
  });

  const types = ['created', 'approved', 'nudge_proposed', 'escalation_proposed'] as const;
  const events: TaskEvent[] = [];
  for (let taskIndex = 0; taskIndex < TASK_COUNT; taskIndex += 1) {
    for (let eventIndex = 0; eventIndex < EVENTS_PER_TASK; eventIndex += 1) {
      events.push({
        id: `e_load_${taskIndex}_${eventIndex}`,
        taskId: tasks[taskIndex].id,
        type: types[eventIndex % types.length],
        actor: 'louis',
        note: `Event beban ${taskIndex}/${eventIndex}`,
        at: iso(-8 + eventIndex),
      });
    }
  }

  return {
    people,
    meetings: [
      {
        id: 'm_load',
        title: 'Rapat beban',
        date: dateOnly(-10),
        transcript: 'Transkrip sintetis untuk uji beban.',
        status: 'extracted',
        trace: [],
        createdAt: iso(-10),
      },
    ],
    tasks,
    events,
    approvals: [],
  };
}

beforeAll(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), 'louis-load-'));
  process.env.LOUIS_DB_FILE = path.join(dir, 'db.json');
  const { createFileStore } = await import('@/lib/db/file-store');
  store = createFileStore();
});

afterAll(async () => {
  delete process.env.LOUIS_DB_FILE;
  if (dir) await rm(dir, { recursive: true, force: true });
});

describe('load test 50 tasks / 200 events', () => {
  it('saves, reads, and chases the dataset without duplicates', async () => {
    const db = makeLoadDb();
    expect(db.tasks).toHaveLength(TASK_COUNT);
    expect(db.events).toHaveLength(EVENT_COUNT);

    const startedAt = performance.now();
    await store.save(db);
    const loaded = await store.get();
    const saveReadMs = performance.now() - startedAt;

    expect(loaded.tasks).toHaveLength(TASK_COUNT);
    expect(loaded.events).toHaveLength(EVENT_COUNT);
    expect(loaded.approvals).toHaveLength(0);

    const chaseStartedAt = performance.now();
    const first = runChase(loaded, { now: WORK_HOUR });
    const chaseMs = performance.now() - chaseStartedAt;
    expect(first.proposed).toBeGreaterThan(0);
    expect(first.proposed).toBeLessThanOrEqual(TASK_COUNT);

    await store.save(loaded);
    const second = runChase(loaded, { now: WORK_HOUR });
    expect(second.proposed).toBe(0);

    const totalMs = performance.now() - startedAt;
    expect(totalMs).toBeLessThan(5000);
    console.log(
      `load 50/200: save+read ${saveReadMs.toFixed(0)}ms, chase ${chaseMs.toFixed(0)}ms, total ${totalMs.toFixed(0)}ms`
    );
  });
});
