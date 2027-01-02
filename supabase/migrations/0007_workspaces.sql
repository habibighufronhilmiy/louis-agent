-- Workspace per tim/agensi: semua data lama masuk workspace demo `w_demo`.
create table if not exists workspaces (
  id text primary key,
  name text not null,
  created_at timestamptz not null default now()
);

alter table workspaces enable row level security;

insert into workspaces (id, name) values ('w_demo', 'Studio Demo')
  on conflict (id) do nothing;

alter table people
  add column if not exists workspace_id text not null default 'w_demo' references workspaces(id);
alter table meetings
  add column if not exists workspace_id text not null default 'w_demo' references workspaces(id);
alter table tasks
  add column if not exists workspace_id text not null default 'w_demo' references workspaces(id);

create index if not exists people_workspace_idx on people(workspace_id);
create index if not exists meetings_workspace_idx on meetings(workspace_id);
create index if not exists tasks_workspace_idx on tasks(workspace_id);
