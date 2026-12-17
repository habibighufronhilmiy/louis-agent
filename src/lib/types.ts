export type Person = {
  id: string;
  name: string;
  email: string;
  managerId: string | null;
  /** PM boleh menyetujui dan mengubah data; anggota hanya melihat tugasnya. */
  role?: 'pm' | 'member';
  /** Anggota nonaktif tetap tersimpan untuk riwayat, tapi tidak dipilih sebagai pemilik. */
  active?: boolean;
};

export type TaskStatus =
  | 'draft'
  | 'unassigned'
  | 'assigned'
  | 'nudged'
  | 'escalated'
  | 'blocked'
  | 'done'
  | 'dropped';

export type Task = {
  id: string;
  meetingId: string;
  title: string;
  ownerId: string | null;
  ownerName: string;
  dueDate: string | null;
  priority: number;
  quote: string;
  confidence: number;
  status: TaskStatus;
  recurring: boolean;
  evidence: string | null;
  reminderCount: number;
  lastNudgeAt: string | null;
  escalatedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type TraceStep = { tool: string; input: string; output: string };

export type Meeting = {
  id: string;
  title: string;
  date: string;
  transcript: string;
  status: 'drafted' | 'extracted' | 'approved';
  trace: TraceStep[];
  createdAt: string;
};

export const EVENT_TYPES = [
  'created',
  'approved',
  'edited',
  'nudged',
  'nudge_proposed',
  'escalation_proposed',
  'escalated',
  'send_failed',
  'blocked',
  'extension_proposed',
  'extension_requested',
  'extension_approved',
  'closed',
  'dropped',
] as const;

export type TaskEventType = (typeof EVENT_TYPES)[number];

export type TaskEvent = {
  id: string;
  taskId: string;
  type: TaskEventType;
  actor: string;
  note: string;
  at: string;
};

export type Approval = {
  id: string;
  kind: 'nudge' | 'escalate' | 'extension';
  taskId: string;
  /** Tenggat yang diminta untuk perpanjangan. Null untuk nudge/eskalasi. */
  proposedDueDate: string | null;
  to: string;
  subject: string;
  body: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  decidedAt: string | null;
};

export type Db = {
  people: Person[];
  meetings: Meeting[];
  tasks: Task[];
  events: TaskEvent[];
  approvals: Approval[];
};

export const OPEN_STATUSES: TaskStatus[] = [
  'unassigned',
  'assigned',
  'nudged',
  'escalated',
  'blocked',
];
