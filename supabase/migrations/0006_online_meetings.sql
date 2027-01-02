-- Rapat online: jadwal, tautan ruang video, dan daftar peserta yang diundang.
alter table meetings
  add column if not exists start_time text,
  add column if not exists duration_minutes integer,
  add column if not exists meeting_url text,
  add column if not exists attendee_ids jsonb not null default '[]'::jsonb;
