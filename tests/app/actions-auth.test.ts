import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SessionUser } from '@/lib/session';

class RedirectSignal extends Error {
  readonly url: string;
  constructor(url: string) {
    super(`NEXT_REDIRECT:${url}`);
    this.url = url;
  }
}

let currentSession: SessionUser | null = null;

const createMeetingMock = vi.fn();
const extractMeetingMock = vi.fn();
const approveDraftsMock = vi.fn();
const decideApprovalMock = vi.fn();
const editTaskMock = vi.fn();
const createPersonMock = vi.fn();
const submitTaskStatusMock = vi.fn();
const mutateMock = vi.fn();
const revalidatePathMock = vi.fn();

vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new RedirectSignal(url);
  },
}));

vi.mock('next/cache', () => ({
  revalidatePath: (path: string) => revalidatePathMock(path),
}));

vi.mock('@/lib/session', () => ({
  getSession: async () => currentSession,
}));

vi.mock('@/lib/db', () => ({
  getDb: async () => ({ people: [], meetings: [], tasks: [], events: [], approvals: [] }),
  mutate: (fn: unknown) => mutateMock(fn),
}));

vi.mock('@/features/meetings/service', () => ({
  createMeeting: (...args: unknown[]) => createMeetingMock(...args),
  extractMeeting: (...args: unknown[]) => extractMeetingMock(...args),
  approveDrafts: (...args: unknown[]) => approveDraftsMock(...args),
}));

vi.mock('@/features/approvals/service', () => ({
  decideApproval: (...args: unknown[]) => decideApprovalMock(...args),
}));

vi.mock('@/features/tasks/edit', () => ({
  editTask: (...args: unknown[]) => editTaskMock(...args),
}));

vi.mock('@/features/people/service', () => ({
  createPerson: (...args: unknown[]) => createPersonMock(...args),
}));

vi.mock('@/features/tasks/service', () => ({
  submitTaskStatus: (...args: unknown[]) => submitTaskStatusMock(...args),
}));

const actions = await import('@/app/actions');

async function expectRedirect(fn: () => Promise<void>): Promise<string> {
  try {
    await fn();
  } catch (err) {
    if (err instanceof RedirectSignal) return err.url;
    throw err;
  }
  throw new Error('Expected redirect to be thrown');
}

function makeForm(entries: Record<string, string>): FormData {
  const form = new FormData();
  for (const [k, v] of Object.entries(entries)) form.set(k, v);
  return form;
}

describe('server actions PM session guards (F2)', () => {
  beforeEach(() => {
    currentSession = null;
    vi.clearAllMocks();
  });

  const unauthorizedSessions: Array<{ label: string; session: SessionUser | null }> = [
    { label: 'no session', session: null },
    {
      label: 'member session',
      session: {
        id: 'p_rani',
        name: 'Rani Kusuma',
        email: 'rani@studio.test',
        role: 'member',
        active: true,
        isDemo: false,
        workspaceId: 'w_demo',
      },
    },
    {
      label: 'inactive PM session',
      session: {
        id: 'p_dinda',
        name: 'Dinda Pratiwi',
        email: 'dinda@studio.test',
        role: 'pm',
        active: false,
        isDemo: false,
        workspaceId: 'w_demo',
      },
    },
  ];

  for (const { label, session } of unauthorizedSessions) {
    it(`blocks all PM write actions for ${label} without mutating state`, async () => {
      currentSession = session;

      const createUrl = await expectRedirect(() =>
        actions.createMeetingAction(
          makeForm({ title: 'Rapat Uji', transcript: 'A'.repeat(60) })
        )
      );
      expect(createUrl).toContain('/meetings/new?err=');
      expect(decodeURIComponent(createUrl)).toContain('Masuk sebagai PM');

      const extractUrl = await expectRedirect(() =>
        actions.extractMeetingAction(makeForm({ meetingId: 'm_01' }))
      );
      expect(extractUrl).toContain('/meetings/m_01?err=');
      expect(decodeURIComponent(extractUrl)).toContain('Masuk sebagai PM');

      const approveUrl = await expectRedirect(() =>
        actions.approveDraftsAction(makeForm({ meetingId: 'm_01' }))
      );
      expect(approveUrl).toContain('/meetings/m_01?err=');
      expect(decodeURIComponent(approveUrl)).toContain('Masuk sebagai PM');

      const decideUrl = await expectRedirect(() =>
        actions.decideApprovalAction(makeForm({ approvalId: 'a_01', decision: 'approve' }))
      );
      expect(decideUrl).toContain('/approvals?failed=1&reason=');
      expect(decodeURIComponent(decideUrl)).toContain('Masuk sebagai PM');

      const chaseUrl = await expectRedirect(() =>
        actions.runChaseAction(makeForm({ force: 'on' }))
      );
      expect(chaseUrl).toContain('/approvals?failed=1&reason=');
      expect(decodeURIComponent(chaseUrl)).toContain('Masuk sebagai PM');

      const updateTaskUrl = await expectRedirect(() =>
        actions.updateTaskAction(makeForm({ taskId: 't_01', title: 'Baru' }))
      );
      expect(updateTaskUrl).toContain('/tasks/t_01?err=');
      expect(decodeURIComponent(updateTaskUrl)).toContain('Masuk sebagai PM');

      const createPersonUrl = await expectRedirect(() =>
        actions.createPersonAction(makeForm({ name: 'Budi', email: 'budi@studio.test' }))
      );
      expect(createPersonUrl).toContain('/people?err=');
      expect(decodeURIComponent(createPersonUrl)).toContain('Masuk sebagai PM');

      expect(createMeetingMock).not.toHaveBeenCalled();
      expect(extractMeetingMock).not.toHaveBeenCalled();
      expect(approveDraftsMock).not.toHaveBeenCalled();
      expect(decideApprovalMock).not.toHaveBeenCalled();
      expect(mutateMock).not.toHaveBeenCalled();
      expect(editTaskMock).not.toHaveBeenCalled();
      expect(createPersonMock).not.toHaveBeenCalled();
    });
  }

  it('allows token-based member submitTaskStatusAction without any login session', async () => {
    currentSession = null;
    submitTaskStatusMock.mockResolvedValue({ ok: true });

    const url = await expectRedirect(() =>
      actions.submitTaskStatusAction(
        makeForm({ token: 'm.t_01.sig', action: 'done', evidence: 'https://doc.test/ok' })
      )
    );

    expect(url).toBe('/t/m.t_01.sig?ok=1');
    expect(submitTaskStatusMock).toHaveBeenCalledWith(
      'm.t_01.sig',
      'done',
      'https://doc.test/ok',
      3,
      'w_demo'
    );
  });
});
