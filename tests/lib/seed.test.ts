import { describe, expect, it } from 'vitest';
import { runChase } from '@/features/agent/chase';
import { today } from '@/lib/date';
import { defaultSeed } from '@/lib/seed';
import { OPEN_STATUSES } from '@/lib/types';

describe('defaultSeed integrity', () => {
  it('uses only synthetic .test domains and has no real personal emails', () => {
    const db = defaultSeed();

    expect(db.people.length).toBeGreaterThan(0);
    for (const person of db.people) {
      expect(person.email).toMatch(/^[^@\s]+@studio\.test$/);
    }

    for (const approval of db.approvals) {
      expect(approval.to).toMatch(/^[^@\s]+@studio\.test$/);
    }

    for (const task of db.tasks) {
      if (task.evidence && task.evidence.startsWith('http')) {
        expect(task.evidence).toMatch(/\.test(\/|$)/);
      }
    }
  });

  it('maintains unique IDs and valid cross-collection references', () => {
    const db = defaultSeed();

    const personIds = new Set(db.people.map((p) => p.id));
    const meetingIds = new Set(db.meetings.map((m) => m.id));
    const taskIds = new Set(db.tasks.map((t) => t.id));
    const eventIds = new Set(db.events.map((e) => e.id));
    const approvalIds = new Set(db.approvals.map((a) => a.id));

    expect(personIds.size).toBe(db.people.length);
    expect(meetingIds.size).toBe(db.meetings.length);
    expect(taskIds.size).toBe(db.tasks.length);
    expect(eventIds.size).toBe(db.events.length);
    expect(approvalIds.size).toBe(db.approvals.length);

    const peopleById = new Map(db.people.map((p) => [p.id, p]));
    for (const person of db.people) {
      if (person.managerId !== null) {
        expect(person.managerId).not.toBe(person.id);
        expect(personIds.has(person.managerId)).toBe(true);
      }
    }

    for (const task of db.tasks) {
      expect(meetingIds.has(task.meetingId)).toBe(true);
      expect(task.quote.trim().length).toBeGreaterThanOrEqual(20);
      expect(task.confidence).toBeGreaterThanOrEqual(0);
      expect(task.confidence).toBeLessThanOrEqual(1);
      if (task.ownerId !== null) {
        const owner = peopleById.get(task.ownerId);
        expect(owner).toBeDefined();
        expect(task.ownerName).toBe(owner?.name);
      }
    }

    for (const event of db.events) {
      expect(taskIds.has(event.taskId)).toBe(true);
    }

    const pendingKeys = new Set<string>();
    for (const approval of db.approvals) {
      expect(taskIds.has(approval.taskId)).toBe(true);
      if (approval.status === 'pending') {
        const key = `${approval.taskId}:${approval.kind}`;
        expect(pendingKeys.has(key)).toBe(false);
        pendingKeys.add(key);
      }
    }
  });

  it('uses relative YYYY-MM-DD dates so overdue, upcoming, done, and demo flows stay active', () => {
    const db = defaultSeed();
    const todayIso = today();

    for (const meeting of db.meetings) {
      expect(meeting.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    for (const task of db.tasks) {
      if (task.dueDate !== null) {
        expect(task.dueDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }

    const openTasks = db.tasks.filter((t) => OPEN_STATUSES.includes(t.status));
    const overdueOpen = openTasks.filter((t) => t.dueDate !== null && t.dueDate < todayIso);
    const upcomingOpen = openTasks.filter((t) => t.dueDate !== null && t.dueDate >= todayIso);
    const doneWithEvidence = db.tasks.filter(
      (t) => t.status === 'done' && Boolean(t.evidence && t.evidence.trim().length > 0)
    );
    const draftedMeetings = db.meetings.filter((m) => m.status === 'drafted');
    const pendingApprovals = db.approvals.filter((a) => a.status === 'pending');

    expect(overdueOpen.length).toBeGreaterThan(0);
    expect(upcomingOpen.length).toBeGreaterThan(0);
    expect(doneWithEvidence.length).toBeGreaterThan(0);
    expect(draftedMeetings.length).toBeGreaterThan(0);
    expect(pendingApprovals.length).toBeGreaterThan(0);
  });

  it('records audit history for every seeded task and allows chase scheduler to propose without duplicates', () => {
    const db = structuredClone(defaultSeed());

    for (const task of db.tasks) {
      const taskEvents = db.events.filter((e) => e.taskId === task.id);
      expect(taskEvents.some((e) => e.type === 'created' && e.actor === 'louis')).toBe(true);
      expect(taskEvents.some((e) => e.type === 'approved')).toBe(true);
      if (task.status === 'done') {
        expect(taskEvents.some((e) => e.type === 'closed')).toBe(true);
      }
    }

    const workNow = new Date();
    workNow.setUTCHours(3, 0, 0, 0);

    const first = runChase(db, { now: workNow });
    expect(first.proposed).toBeGreaterThan(0);

    const second = runChase(db, { now: workNow });
    expect(second.proposed).toBe(0);
  });
});
