# 06 Data & Database

## Bentuk penyimpanan

Ada dua adapter dengan bentuk data yang sama:

- **Supabase (Postgres)** — dipakai bila `SUPABASE_URL` dan
  `SUPABASE_SERVICE_ROLE_KEY` diisi. Ini jalur produksi.
- **Berkas JSON** di `.data/db.json` — dipakai bila env Supabase kosong. Untuk
  pengembangan lokal, test, dan demo offline.

Keduanya mengembalikan objek dengan lima koleksi: `people`, `meetings`, `tasks`,
`events`, `approvals`. Kode fitur tidak tahu backend mana yang aktif.
`LOUIS_STORE=file` memaksa JSON walau kredensial Supabase ada, supaya pengujian
lokal tidak menyentuh database produksi.

```
{
  "people":    Person[],
  "meetings":  Meeting[],
  "tasks":     Task[],
  "events":    TaskEvent[],
  "approvals": Approval[]
}
```

## Skema per koleksi

#### workspaces

| Field | Tipe | Catatan |
| --- | --- | --- |
| `id` | string | `w_` + 10 karakter; data lama memakai `w_demo` |
| `name` | string | Nama tim/agensi |
| `createdAt` | ISO string | |

`Person`, `Meeting`, dan `Task` memiliki `workspaceId`; data lama tanpa nilai
tersebut dianggap milik `w_demo`. `events` dan `approvals` mengikuti workspace
melalui `taskId`. Migrasi `0007_workspaces.sql` membuat tabel `workspaces`,
menambah kolom `workspace_id` di people/meetings/tasks (default `w_demo`), dan
mengisi workspace demo.

`Person` juga punya `inviteStatus` (`sent`/`failed`/`skipped`/`none`) dan
`invitedAt`; migrasi `0008_people_invite.sql` menambah kolom `invite_status`
dan `invited_at` di tabel `people`.

## people

| Field | Tipe | Catatan |
| --- | --- | --- |
| `id` | string | `p_` + 10 karakter |
| `name` | string | Nama tampilan |
| `email` | string | Dipakai sebagai penerima pengingat |
| `managerId` | string \| null | Tujuan eskalasi |

### meetings

| Field | Tipe | Catatan |
| --- | --- | --- |
| `id` | string | `m_` |
| `title` | string (≤120) | |
| `date` | `YYYY-MM-DD` | Tanggal lokal, bukan UTC |
| `transcript` | string (≤40.000) | Dipotong saat disimpan; kosong untuk rapat online yang belum selesai |
| `summary` | string \| null | Opsional; ringkasan otomatis dari transkrip (hanya tampilan) |
| `status` | `drafted` \| `extracted` \| `approved` | |
| `trace` | `TraceStep[]` | Empat langkah terakhir |
| `createdAt` | ISO string | |
| `startTime` | `HH:MM` \| null | Opsional; jam mulai WIB untuk rapat online |
| `durationMinutes` | number \| null | Opsional; 15–240 menit |
| `meetingUrl` | string \| null | Opsional; tautan ruang Jitsi `https://meet.jit.si/louis-<acak>` |
| `attendeeIds` | string[] | Opsional; id orang yang diundang lewat email |

Migrasi `0006_online_meetings.sql` menambah kolom `start_time`,
`duration_minutes`, `meeting_url`, dan `attendee_ids` (jsonb) pada `meetings`.
Migrasi `0009_meeting_summary.sql` menambah kolom `summary` (text) pada
`meetings`.

### tasks

| Field | Tipe | Catatan |
| --- | --- | --- |
| `id` | string | `t_` |
| `meetingId` | string | |
| `title` | string (≤160) | |
| `ownerId` | string \| null | Null bila belum ditentukan |
| `ownerName` | string | Disimpan untuk tampilan cepat |
| `dueDate` | `YYYY-MM-DD` \| null | |
| `priority` | 1–3 | |
| `quote` | string | Wajib lolos grounding |
| `confidence` | 0–1 | |
| `status` | lihat daftar status | |
| `recurring` | boolean | Hasil deteksi kemiripan |
| `evidence` | string \| null | Bukti penutupan atau catatan hambatan |
| `reminderCount` | number | Bertambah saat pengingat disetujui |
| `lastNudgeAt` | ISO \| null | |
| `escalatedAt` | ISO \| null | |
| `createdAt`, `updatedAt` | ISO | |

Status: `draft`, `unassigned`, `assigned`, `nudged`, `escalated`, `blocked`,
`done`, `dropped`. Keterlambatan tidak disimpan sebagai status; UI
menurunkannya dari `dueDate`.

### events

| Field | Tipe | Catatan |
| --- | --- | --- |
| `id` | string | `e_` |
| `taskId` | string | |
| `type` | `created`, `approved`, `edited`, `nudge_proposed`, `nudged`, `escalation_proposed`, `escalated`, `send_failed`, `blocked`, `extension_proposed`, `extension_requested`, `extension_approved`, `closed`, `dropped` | |
| `actor` | string | `louis` untuk aksi agen |
| `note` | string | Alasan singkat |
| `at` | ISO | |

### approvals

| Field | Tipe | Catatan |
| --- | --- | --- |
| `id` | string | `a_` |
| `kind` | `nudge` \| `escalate` \| `extension` | |
| `taskId` | string | |
| `proposedDueDate` | `YYYY-MM-DD` \| null | Hanya untuk `extension` |
| `to` | string | Email tujuan |
| `subject`, `body` | string | Bisa diedit sebelum dikirim |
| `status` | `pending` \| `approved` \| `rejected` | |
| `createdAt`, `decidedAt` | ISO | |

## Aturan integritas yang dijaga kode

1. Satu tugas hanya boleh punya satu usulan `pending` per jenis. Dicek di
   `runChase` lewat `alreadyPending`.
2. Pengingat maksimal 2 per tugas per 7 hari, dihitung dari `events` bertipe
   `nudged`.
3. Tugas hanya bisa ditutup bila statusnya termasuk `OPEN_STATUSES` dan bukti
   minimal 3 karakter.
4. Token tugas terikat ke satu `taskId` lewat HMAC dan membawa peran: `m`
   (pemilik, boleh mengubah status) atau `v` (atasan, hanya membaca). Token
   tidak bisa dipalsukan tanpa `TOKEN_SECRET`, dan peran tidak bisa ditukar.
5. Transisi status hanya terjadi di tiga tempat: `approveDrafts`, `runChase`
   (usulan), dan `decideApproval`/`submitTaskStatus` (aksi manusia), ditambah
   `editTask` untuk perubahan manual oleh PM.
6. Perpanjangan tenggat tidak langsung berlaku: pemilik mengajukan usulan
   `extension`, dan tenggat baru hanya ditulis setelah `decideApproval`
   menyetujuinya.

Migrasi Supabase: `0001_init.sql`, `0002_remove_overdue_status.sql`,
`0003_rename_approved_to_unassigned.sql`, lalu `0004_extension_approvals.sql`
(menambah `extension` pada `kind`, kolom `proposed_due_date`, dan tipe kejadian
baru).

## Skema Supabase

Berkas migrasi yang dijalankan berurutan: `supabase/migrations/0001_init.sql`,
`supabase/migrations/0002_remove_overdue_status.sql`, lalu
`0003_rename_approved_to_unassigned.sql`. Migrasi `0002` memindahkan baris
`overdue` yang tersisa ke `assigned`, atau `approved` bila belum punya pemilik,
sebelum mengganti constraint. Migrasi `0003` mengganti `approved` menjadi
`unassigned`. Berkas JSON lokal tidak ikut migrasi SQL; setelah rename, jalankan
`npm run seed` agar `.data/db.json` ditanam ulang tanpa status `approved`.
Salinan di bawah untuk rujukan cepat; berkas SQL adalah sumber kebenaran.

```sql
create table people (
  id text primary key,
  name text not null,
  email text not null,
  manager_id text references people(id)
);

create table meetings (
  id text primary key,
  title text not null,
  meeting_date date not null,
  transcript text not null,
  status text not null check (status in ('drafted','extracted','approved')),
  trace jsonb not null default '[]',
  created_at timestamptz not null default now()
);

create table tasks (
  id text primary key,
  meeting_id text not null references meetings(id) on delete cascade,
  title text not null,
  owner_id text references people(id),
  owner_name text not null,
  due_date date,
  priority smallint not null check (priority between 1 and 3),
  quote text not null,
  confidence numeric(3,2) not null check (confidence between 0 and 1),
  status text not null,
  recurring boolean not null default false,
  evidence text,
  reminder_count smallint not null default 0,
  last_nudge_at timestamptz,
  escalated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table events (
  id text primary key,
  task_id text not null references tasks(id) on delete cascade,
  type text not null,
  actor text not null,
  note text not null,
  at timestamptz not null default now(),
  constraint events_type_check check (
    type in (
      'created', 'approved', 'nudged', 'nudge_proposed', 'escalation_proposed',
      'escalated', 'blocked', 'extension_requested', 'closed', 'dropped'
    )
  )
);

create table approvals (
  id text primary key,
  kind text not null check (kind in ('nudge','escalate')),
  task_id text not null references tasks(id) on delete cascade,
  to_email text not null,
  subject text not null,
  body text not null,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

create unique index approvals_pending_unique
  on approvals (task_id, kind) where status = 'pending';

create index events_task_time on events (task_id, at desc);
create index tasks_status_due on tasks (status, due_date);
```

Catatan penting:

- Indeks unik parsial `approvals_pending_unique` menjadi jaring pengaman
  lintas proses; `alreadyPending` di `runChase` tetap mencegah duplikat dalam
  satu snapshot.
- Adapter Supabase menangani `23505` dari indeks ini: usulan pending yang
  sudah tersimpan dipertahankan, duplikat dari snapshot dibuang, lalu simpan
  diulang sekali. Baris non-pending ditulis lebih dulu agar pengganti pending
  bisa memakai kunci yang sama.
- `tasks.status` diberi `check` agar status liar tidak masuk.
- `events.type` dibatasi `events_type_check` agar sama dengan `EVENT_TYPES` di
  `src/lib/types.ts`; `0001_init.sql` juga menambahkan constraint ke database
  lama lewat blok idempoten.
- Semua tanggal memakai `date` lokal untuk tenggat dan `timestamptz` untuk
  kejadian, supaya bug zona waktu tidak terulang (lihat `docs/17`).
- RLS: aktifkan, cabut hak tulis dari client, dan hanya izinkan lewat service
  role di server.

## Data demo

`src/lib/seed.ts` membuat empat orang, tiga rapat, sembilan tugas dengan status
beragam (termasuk satu yang sudah lewat tenggat, satu berulang, satu selesai
dengan bukti), dan satu usulan eskalasi yang menunggu. Semua sintetis.

- JSON: `npm run seed` menghapus berkas; seed ditanam ulang saat server berjalan.
- Supabase: seed ditanam otomatis saat tabel `people` kosong. Untuk mengulang,
  kosongkan kelima tabel lewat SQL Editor, lalu buka aplikasi sekali.
