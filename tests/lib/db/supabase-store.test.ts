import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import { createSupabaseStore, reconcileApprovals } from '@/lib/db/supabase-store';
import type { Approval, Db } from '@/lib/types';

function approval(overrides: Partial<Approval> = {}): Approval {
  return {
    id: 'a1',
    kind: 'nudge',
    taskId: 't1',
    proposedDueDate: null,
    to: 'rani@test',
    subject: 'Pengingat',
    body: 'Isi',
    status: 'pending',
    createdAt: '2026-12-01T00:00:00.000Z',
    decidedAt: null,
    ...overrides,
  };
}

function approvalRow(a: Approval): Record<string, unknown> {
  return {
    id: a.id,
    kind: a.kind,
    task_id: a.taskId,
    proposed_due_date: a.proposedDueDate,
    to_email: a.to,
    subject: a.subject,
    body: a.body,
    status: a.status,
    created_at: a.createdAt,
    decided_at: a.decidedAt,
  };
}

function makeDb(approvals: Approval[]): Db {
  return {
    people: [{ id: 'p1', name: 'Rani', email: 'rani@test', managerId: null, role: 'member', active: true }],
    meetings: [],
    tasks: [],
    events: [],
    approvals,
  };
}

type FakeError = { code?: string; message: string };
type FakeResult = { data?: unknown; error?: FakeError | null };
type UpsertCall = { table: string; rows: Record<string, unknown>[] };

class FakeQuery {
  constructor(
    private readonly fake: FakeClient,
    private readonly table: string
  ) {}

  select() {
    return {
      order: () => Promise.resolve({ data: this.fake.rowsFor(this.table), error: null }),
    };
  }

  upsert(rows: Record<string, unknown>[]) {
    return this.fake.upsert(this.table, rows);
  }

  delete() {
    return {
      not: () => Promise.resolve({ error: null }),
    };
  }
}

class FakeClient {
  readonly upserts: UpsertCall[] = [];
  approvalRows: Record<string, unknown>[] = [];
  failPendingUpserts = 0;
  failTable: string | null = null;

  from(table: string) {
    return new FakeQuery(this, table);
  }

  rowsFor(table: string) {
    return table === 'approvals' ? this.approvalRows : [];
  }

  async upsert(table: string, rows: Record<string, unknown>[]): Promise<FakeResult> {
    this.upserts.push({ table, rows });
    if (this.failTable === table) {
      return {
        error: {
          code: '23505',
          message: `duplicate key value violates unique constraint "${table}_pkey"`,
        },
      };
    }
    if (
      table === 'approvals' &&
      this.failPendingUpserts > 0 &&
      rows.some((row) => row.status === 'pending')
    ) {
      this.failPendingUpserts -= 1;
      return {
        error: {
          code: '23505',
          message: 'duplicate key value violates unique constraint "approvals_pending_unique"',
        },
      };
    }
    return { error: null };
  }
}

describe('reconcileApprovals', () => {
  it('keeps the stored pending approval over an incoming duplicate', () => {
    const existing = approval({ id: 'a-old' });
    const incoming = approval({ id: 'a-new' });

    expect(reconcileApprovals([existing], [incoming])).toEqual([existing]);
  });

  it('frees the key when the stored pending approval is retired', () => {
    const existing = approval({ id: 'a-old' });
    const retired: Approval = {
      ...existing,
      status: 'rejected',
      decidedAt: '2026-12-02T00:00:00.000Z',
    };
    const replacement = approval({ id: 'a-new' });

    expect(reconcileApprovals([existing], [retired, replacement])).toEqual([
      retired,
      replacement,
    ]);
  });

  it('uses the incoming version for the same id', () => {
    const existing = approval({ id: 'a1' });
    const decided: Approval = {
      ...existing,
      status: 'approved',
      decidedAt: '2026-12-02T00:00:00.000Z',
    };

    expect(reconcileApprovals([existing], [decided])).toEqual([decided]);
  });

  it('drops duplicate pending approvals within the incoming snapshot', () => {
    const first = approval({ id: 'a1' });
    const second = approval({ id: 'a2' });

    expect(reconcileApprovals([], [first, second])).toEqual([first]);
  });

  it('does not resurrect a pending approval removed from the snapshot', () => {
    const existing = approval({ id: 'a-old' });

    expect(reconcileApprovals([existing], [])).toEqual([]);
  });
});

describe('createSupabaseStore save', () => {
  it('re-reads and retries once when a pending approval hits 23505', async () => {
    const fake = new FakeClient();
    const existing = approval({ id: 'a-old' });
    const incoming = approval({ id: 'a-new' });
    fake.approvalRows = [approvalRow(existing)];
    fake.failPendingUpserts = 1;
    const store = createSupabaseStore(fake as unknown as SupabaseClient);

    await expect(store.save(makeDb([incoming]))).resolves.toBeUndefined();

    const pendingUpserts = fake.upserts.filter(
      (call) => call.table === 'approvals' && call.rows.some((row) => row.status === 'pending')
    );
    expect(pendingUpserts).toHaveLength(2);
    expect(pendingUpserts[0].rows).toEqual([approvalRow(incoming)]);
    expect(pendingUpserts[1].rows).toEqual([approvalRow(existing)]);
  });

  it('does not retry a conflict from another table', async () => {
    const fake = new FakeClient();
    fake.failTable = 'people';
    const store = createSupabaseStore(fake as unknown as SupabaseClient);

    await expect(store.save(makeDb([]))).rejects.toThrow('[db] upsert people');
    expect(fake.upserts.filter((call) => call.table === 'approvals')).toHaveLength(0);
  });

  it('stops after one retry when the conflict persists', async () => {
    const fake = new FakeClient();
    fake.approvalRows = [approvalRow(approval({ id: 'a-old' }))];
    fake.failPendingUpserts = 2;
    const store = createSupabaseStore(fake as unknown as SupabaseClient);

    await expect(store.save(makeDb([approval({ id: 'a-new' })]))).rejects.toThrow(
      'approvals_pending_unique'
    );

    const pendingUpserts = fake.upserts.filter(
      (call) => call.table === 'approvals' && call.rows.some((row) => row.status === 'pending')
    );
    expect(pendingUpserts).toHaveLength(2);
  });

  it('writes decided rows before pending rows', async () => {
    const fake = new FakeClient();
    const existing = approval({ id: 'a-old' });
    const retired: Approval = {
      ...existing,
      status: 'rejected',
      decidedAt: '2026-12-02T00:00:00.000Z',
    };
    const replacement = approval({ id: 'a-new' });
    const store = createSupabaseStore(fake as unknown as SupabaseClient);

    await store.save(makeDb([retired, replacement]));

    const approvalUpserts = fake.upserts.filter((call) => call.table === 'approvals');
    expect(approvalUpserts).toHaveLength(2);
    expect(approvalUpserts[0].rows).toEqual([approvalRow(retired)]);
    expect(approvalUpserts[1].rows).toEqual([approvalRow(replacement)]);
  });
});
