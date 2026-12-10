-- 0002: perpanjangan sebagai usulan, bukan perubahan langsung.
-- Jalankan setelah 0001_init.sql.

alter table approvals drop constraint if exists approvals_kind_check;
alter table approvals
  add constraint approvals_kind_check
  check (kind in ('nudge', 'escalate', 'extension'));

alter table approvals add column if not exists proposed_due_date date;

comment on column approvals.proposed_due_date is
  'Tenggat yang diminta untuk perpanjangan; null untuk pengingat dan eskalasi.';
