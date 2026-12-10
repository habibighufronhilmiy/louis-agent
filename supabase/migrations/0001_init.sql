-- Louis: skema awal untuk Supabase/Postgres.
-- Jalankan di SQL Editor Supabase, sekali, sebelum aplikasi memakai service role.

create table if not exists people (
  id text primary key,
  name text not null,
  email text not null default '',
  manager_id text references people(id)
);

create table if not exists meetings (
  id text primary key,
  title text not null,
  meeting_date date not null,
  transcript text not null,
  status text not null check (status in ('drafted', 'extracted', 'approved')),
  trace jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists tasks (
  id text primary key,
  meeting_id text not null references meetings(id) on delete cascade,
  title text not null,
  owner_id text references people(id),
  owner_name text not null,
  due_date date,
  priority smallint not null check (priority between 1 and 3),
  quote text not null,
  confidence numeric(3, 2) not null check (confidence between 0 and 1),
  status text not null check (
    status in ('draft', 'approved', 'assigned', 'nudged', 'overdue', 'escalated', 'blocked', 'done', 'dropped')
  ),
  recurring boolean not null default false,
  evidence text,
  reminder_count smallint not null default 0,
  last_nudge_at timestamptz,
  escalated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists events (
  id text primary key,
  task_id text not null references tasks(id) on delete cascade,
  type text not null,
  actor text not null,
  note text not null default '',
  at timestamptz not null default now(),
  constraint events_type_check check (
    type in (
      'created', 'approved', 'edited', 'nudged', 'nudge_proposed',
      'escalation_proposed', 'escalated', 'send_failed', 'blocked',
      'extension_proposed', 'extension_requested', 'extension_approved',
      'closed', 'dropped'
    )
  )
);

-- For databases created before this constraint existed. Inspect events first
-- if it fails because a row uses an unknown type.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'events'::regclass and conname = 'events_type_check'
  ) then
    alter table events add constraint events_type_check check (
      type in (
        'created', 'approved', 'edited', 'nudged', 'nudge_proposed',
        'escalation_proposed', 'escalated', 'send_failed', 'blocked',
        'extension_proposed', 'extension_requested', 'extension_approved',
        'closed', 'dropped'
      )
    );
  end if;
end $$;

create table if not exists approvals (
  id text primary key,
  kind text not null check (kind in ('nudge', 'escalate')),
  task_id text not null references tasks(id) on delete cascade,
  to_email text not null,
  subject text not null,
  body text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

-- Satu usulan pending per tugas per jenis. Menggantikan pengecekan di kode.
create unique index if not exists approvals_pending_unique
  on approvals (task_id, kind)
  where status = 'pending';

create index if not exists events_task_time on events (task_id, at desc);
create index if not exists tasks_status_due on tasks (status, due_date);
create index if not exists tasks_meeting on tasks (meeting_id);

-- Akses hanya lewat service role dari server. Anon dan authenticated ditolak.
alter table people enable row level security;
alter table meetings enable row level security;
alter table tasks enable row level security;
alter table events enable row level security;
alter table approvals enable row level security;

revoke all on table people, meetings, tasks, events, approvals from anon, authenticated;
