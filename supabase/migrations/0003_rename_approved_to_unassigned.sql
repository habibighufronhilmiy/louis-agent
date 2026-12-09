update tasks set status = 'unassigned' where status = 'approved';

alter table tasks drop constraint if exists tasks_status_check;

alter table tasks add constraint tasks_status_check check (
  status in ('draft', 'unassigned', 'assigned', 'nudged', 'escalated', 'blocked', 'done', 'dropped')
);
