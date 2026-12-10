export type Person = {
  id: string;
  name: string;
  email: string;
  managerId: string | null;
};

export type TaskStatus =
  | 'draft'
  | 'approved'
  | 'assigned'
  | 'nudged'
  | 'overdue'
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

export type TaskEvent = {
  id: string;
  taskId: string;
  type:
    | 'created'
    | 'approved'
    | 'edited'
    | 'nudged'
    | 'nudge_proposed'
    | 'escalation_proposed'
    | 'escalated'
    | 'send_failed'
    | 'blocked'
    | 'extension_proposed'
    | 'extension_requested'
    | 'extension_approved'
    | 'closed'
    | 'dropped';
  actor: string;
  note: string;
  at: string;
};

export type ApprovalKind = 'nudge' | 'escalate' | 'extension';

export type Approval = {
  id: string;
  kind: ApprovalKind;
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
  'approved',
  'assigned',
  'nudged',
  'overdue',
  'escalated',
  'blocked',
];
