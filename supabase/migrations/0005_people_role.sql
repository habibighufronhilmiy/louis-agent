alter table people
  add column if not exists role text not null default 'member',
  add column if not exists active boolean not null default true;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'people'::regclass and conname = 'people_role_check'
  ) then
    alter table people add constraint people_role_check check (role in ('pm', 'member'));
  end if;
end $$;

update people set role = 'pm' where id = 'p_dinda';

