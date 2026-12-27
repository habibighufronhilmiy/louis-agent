import { describe, expect, it } from 'vitest';
import {
  auditFilterTabs,
  eventTypeLabel,
  filterAuditEvents,
  parseAuditTypeFilter,
} from '@/features/audit/view';
import type { TaskEvent } from '@/lib/types';

const events: TaskEvent[] = [
  { id: 'e_1', taskId: 't_1', type: 'created', actor: 'louis', note: 'Diusulkan', at: '2026-12-20T09:00:00Z' },
  { id: 'e_2', taskId: 't_1', type: 'approved', actor: 'Dinda', note: 'Disetujui', at: '2026-12-20T10:00:00Z' },
  { id: 'e_3', taskId: 't_1', type: 'nudged', actor: 'Dinda', note: 'Diingatkan', at: '2026-12-21T09:00:00Z' },
  { id: 'e_4', taskId: 't_1', type: 'extension_requested', actor: 'Rani', note: 'Minta +5 hari', at: '2026-12-22T09:00:00Z' },
];

describe('helper filter halaman Audit (R4)', () => {
  it('memvalidasi parameter filter tipe kejadian dan jatuh kembali ke all', () => {
    expect(parseAuditTypeFilter(undefined)).toBe('all');
    expect(parseAuditTypeFilter('all')).toBe('all');
    expect(parseAuditTypeFilter('nudged')).toBe('nudged');
    expect(parseAuditTypeFilter('extension_requested')).toBe('extension_requested');
    expect(parseAuditTypeFilter('invalid_type')).toBe('all');
  });

  it('menyaring kejadian sesuai tipe dan mengurutkan dari terbaru', () => {
    expect(filterAuditEvents(events, 'all').map((e) => e.id)).toEqual(['e_4', 'e_3', 'e_2', 'e_1']);
    expect(filterAuditEvents(events, 'nudged').map((e) => e.id)).toEqual(['e_3']);
    expect(filterAuditEvents(events, 'send_failed')).toEqual([]);
  });

  it('menyusun tab filter beserta jumlah dan label bahasa Indonesia', () => {
    const tabs = auditFilterTabs(events, 'all');
    expect(tabs[0]).toEqual({ key: 'all', label: 'Semua', count: 4 });
    expect(tabs.find((t) => t.key === 'nudged')).toEqual({
      key: 'nudged',
      label: 'Diingatkan',
      count: 1,
    });
    expect(eventTypeLabel('extension_approved')).toBe('Perpanjangan disetujui');
  });
});
