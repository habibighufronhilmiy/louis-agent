-- 0004: perpanjangan sebagai usulan, bukan perubahan langsung.
-- Jalankan setelah 0001, 0002, dan 0003.

alter table approvals drop constraint if exists approvals_kind_check;
alter table approvals
  add constraint approvals_kind_check
  check (kind in ('nudge', 'escalate', 'extension'));

alter table approvals add column if not exists proposed_due_date date;

comment on column approvals.proposed_due_date is
  'Tenggat yang diminta untuk perpanjangan; null untuk pengingat dan eskalasi.';

-- Tipe kejadian baru: edit manual, gagal kirim, dan siklus perpanjangan.
alter table events drop constraint if exists events_type_check;
alter table events add constraint events_type_check check (
  type in (
    'created', 'approved', 'edited', 'nudged', 'nudge_proposed',
    'escalation_proposed', 'escalated', 'send_failed', 'blocked',
    'extension_proposed', 'extension_requested', 'extension_approved',
    'closed', 'dropped'
  )
);
