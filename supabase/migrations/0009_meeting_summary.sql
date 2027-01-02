-- Ringkasan rapat otomatis yang dibuat saat transkrip disimpan.
alter table meetings
  add column if not exists summary text;
