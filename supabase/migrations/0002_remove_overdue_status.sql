update tasks
set status = case when owner_id is null then 'approved' else 'assigned' end
where status = 'overdue';

alter table tasks drop constraint if exists tasks_status_check;

alter table tasks add constraint tasks_status_check check (
  status in ('draft', 'approved', 'unassigned', 'assigned', 'nudged', 'escalated', 'blocked', 'done', 'dropped')
);
