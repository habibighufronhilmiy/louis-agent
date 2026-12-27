import { EVENT_TYPES, type TaskEvent, type TaskEventType } from '@/lib/types';

export type AuditTypeFilter = 'all' | TaskEventType;

const EVENT_TYPE_SET = new Set<string>(EVENT_TYPES);

const LABELS: Record<TaskEventType, string> = {
  created: 'Diusulkan',
  approved: 'Disetujui',
  edited: 'Diubah',
  nudged: 'Diingatkan',
  nudge_proposed: 'Usul pengingat',
  escalation_proposed: 'Usul eskalasi',
  escalated: 'Dieskalasi',
  send_failed: 'Gagal kirim',
  blocked: 'Terhambat',
  extension_proposed: 'Usul perpanjangan',
  extension_requested: 'Minta perpanjangan',
  extension_approved: 'Perpanjangan disetujui',
  closed: 'Selesai',
  dropped: 'Dibuang',
};

const CORE_TYPES: TaskEventType[] = [
  'created',
  'approved',
  'nudged',
  'escalated',
  'blocked',
  'extension_requested',
  'extension_approved',
  'closed',
  'send_failed',
];

export function parseAuditTypeFilter(raw: string | undefined): AuditTypeFilter {
  if (!raw || raw === 'all') return 'all';
  return EVENT_TYPE_SET.has(raw) ? (raw as TaskEventType) : 'all';
}

export function eventTypeLabel(type: TaskEventType): string {
  return LABELS[type];
}

export function filterAuditEvents(
  events: TaskEvent[],
  type: AuditTypeFilter,
  limit = 80
): TaskEvent[] {
  return events
    .filter((event) => (type === 'all' ? true : event.type === type))
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, limit);
}

export function auditFilterTabs(
  events: TaskEvent[],
  active: AuditTypeFilter
): Array<{ key: AuditTypeFilter; label: string; count: number }> {
  const counts = new Map<TaskEventType, number>();
  for (const event of events) {
    counts.set(event.type, (counts.get(event.type) ?? 0) + 1);
  }

  const ordered: TaskEventType[] = [...CORE_TYPES];
  for (const type of EVENT_TYPES) {
    if (!ordered.includes(type) && ((counts.get(type) ?? 0) > 0 || active === type)) {
      ordered.push(type);
    }
  }

  return [
    { key: 'all', label: 'Semua', count: events.length },
    ...ordered.map((type) => ({
      key: type,
      label: LABELS[type],
      count: counts.get(type) ?? 0,
    })),
  ];
}
