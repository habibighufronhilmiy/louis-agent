-- Peran dan status aktif anggota tim untuk autentikasi.
alter table people
  add column if not exists role text not null default 'member'
    check (role in ('pm', 'member'));

alter table people
  add column if not exists active boolean not null default true;

-- Dinda adalah PM pada data demo.
update people set role = 'pm' where id = 'p_dinda' or email = 'dinda@studio.test';
