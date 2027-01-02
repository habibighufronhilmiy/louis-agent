-- Status pengiriman undangan anggota (diisi saat PM menambah anggota).
alter table people
  add column if not exists invite_status text not null default 'none'
    check (invite_status in ('sent', 'failed', 'skipped', 'none'));
alter table people
  add column if not exists invited_at timestamptz;
