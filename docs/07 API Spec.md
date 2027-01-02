# 07 API Spec

Aplikasi ini memakai **server actions** untuk semua mutasi, jadi tidak ada REST
publik untuk operasi tulis. Yang tersedia sebagai route hanya penjadwal.

## Server actions (`src/app/actions.ts`)

Semua mengembalikan `void` dan diakhiri `redirect`, karena dipakai langsung dari
form. Kesalahan validasi dikirim balik lewat query string.

### `createMeetingAction(formData)`

Masukan: `title` (wajib), `date` (opsional, default hari ini), `transcript`
(wajib, min 40 karakter).

Efek: menambah satu `Meeting` berstatus `drafted`.

Kegagalan: `redirect('/meetings/new?err=1')`.

### `extractMeetingAction(formData)`

Masukan: `meetingId`.

Efek: menjalankan `runExtraction`, menghapus draft lama untuk rapat itu,
menambah tugas berstatus `draft`, menyimpan trace, mengubah status rapat menjadi
`extracted`.

Waktu: hingga ±45 detik bila dua model dicoba.

### `approveDraftsAction(formData)`

Masukan: `meetingId`, dan untuk setiap draft: `keep_<id>` (`on` bila disimpan),
`title_<id>`, `owner_<id>`, `due_<id>`, dan `confirm_<id>` (`on` bila usulan
keyakinan rendah sudah dibaca).

Efek: tugas disimpan menjadi `assigned` (dengan pemilik) atau `approved` (tanpa
pemilik); yang tidak dicentang menjadi `dropped`. Status rapat menjadi
`approved`. Satu kejadian audit per tugas.

Kegagalan: `redirect('/meetings/<id>?err=<pesan>')` bila ada usulan keyakinan
rendah (< 0,6) yang disimpan tanpa `confirm_<id>`. Tidak ada tugas yang berubah
saat itu; menyimpan sebagian dilarang supaya suntingan tidak hilang.

### `decideApprovalAction(formData)`

Masukan: `approvalId`, `decision` (`approve`/`reject`), `subject`, `body`.

Efek: status persetujuan diperbarui. Bila disetujui: email dikirim (bila Resend
aktif), tugas berubah menjadi `nudged` (dengan `reminderCount + 1`) atau
`escalated`, kejadian audit dicatat.

Hasil diteruskan ke halaman, bukan dibuang:

| Hasil | Query | Arti |
| --- | --- | --- |
| `sent` | `?sent=1` | Email terkirim |
| `queued` | `?queued=1` | Keputusan tersimpan, email belum dikonfigurasi |
| `failed` | `?failed=1&reason=<pesan>` | Keputusan tersimpan, pengiriman gagal |
| `rejected` | `?rejected=1` | Ditolak, tidak ada pengiriman |
| `stale` | `?stale=1` | Usulan sudah diproses sebelumnya |

Kegagalan: usulan yang sudah diproses tidak dikirim ulang (`stale`). Email yang
gagal **tidak** dilaporkan sebagai berhasil, walau status tugas sudah berubah.

### `runChaseAction(formData)`

Masukan opsional: `force=on` untuk mengabaikan jam kerja (khusus demo).

Efek: memanggil `runChase`, membuat usulan `pending`, mencatat kejadian.

### `submitTaskStatusAction(formData)`

Masukan: `token` (harus bertanda peran `m`), `action`
(`done`/`blocked`/`extension`), `evidence`.

Efek:
- `done` — status `done`, `evidence` wajib ≥ 3 karakter.
- `blocked` — status `blocked`, memicu usul eskalasi pada penjadwalan berikutnya.
- `extension` — membuat baris `approvals` bertipe `extension` berisi
  `proposedDueDate` (+3 hari). **Tenggat belum berubah** sampai usulan itu
  disetujui. Permintaan ganda yang masih pending ditolak.

Kegagalan: `redirect('/t/<token>?err=<pesan>')`. Tautan peran `v` (atasan)
ditolak.

### `updateTaskAction(formData)`

Masukan: `taskId`, `title`, `ownerId`, `dueDate`, `intent` (`cancel` untuk
membatalkan).

Efek: `editTask` mengubah judul, pemilik, tenggat, atau membatalkan tugas.
Tugas yang masih `approved` (tanpa pemilik) menjadi `assigned` begitu pemilik
diisi. Tugas yang sudah dieskalasi kembali ke `assigned` bila pemilik atau
tenggat berubah.

### `createPersonAction(formData)`

Masukan: `name`, `email`, `managerId`.

Efek: menambah anggota. Email divalidasi dan tidak boleh ganda; atasan harus
orang yang sudah terdaftar.

### `createOnlineMeetingAction(formData)`

Masukan: `title`, `date` (`YYYY-MM-DD`), `startTime` (`HH:MM` WIB),
`durationMinutes` (15–240), `attendees` (satu atau lebih id `people`, opsional).
Hanya PM.

Efek: membuat `meetings` baru (status `drafted`, transkrip kosong) dengan
`meetingUrl` Jitsi acak `https://meet.jit.si/louis-<kode>`, lalu mengirim undangan
Brevo ke peserta terpilih (`sent`, `failed`, atau alasan `skipped` bila kunci
email kosong). Redirect ke `/meetings/<id>?saved=online&invited=..&failed=..`.

### `attachTranscriptAction(formData)`

Masukan: `meetingId`, `transcript` (minimal 40 karakter). Hanya PM. Menyimpan
transkrip pada rapat (termasuk rapat online) agar ekstraksi bisa dijalankan.

### `saveMeetingNotesAction(formData)`

Masukan: `meetingId`, `transcript` (minimal 40 karakter, dipotong 40.000).
Untuk semua anggota workspace yang login (PM maupun anggota). Efek: menyimpan
transkrip, membuat ringkasan otomatis (`summarizeTranscript` → Gemini atau
fallback deterministik), lalu menjalankan ekstraksi bila status rapat belum
`approved` (tugas tetap draft untuk Gerbang 1). Rapat `approved` hanya
diperbarui transkrip + ringkasannya. Redirect PM ke
`/meetings/<id>?saved=notes`; anggota tetap di `/meetings/<id>/catat?saved=1`.
Galat validasi → `?err=<pesan>`.

## Route

### `createWorkspaceAction(formData)`

Masukan: `name`, `workspaceName`. Hanya untuk pengguna yang sudah login (di
`/onboarding`) dan belum punya workspace. Efek: membuat baris `workspaces` baru
dan baris `people` untuk email akun tersebut dengan `role: 'pm'`, `active: true`,
`workspaceId` baru. Email yang sudah terdaftar di workspace mana pun ditolak.
Berbeda dari aksi PM lain, ini **tidak** memerlukan persetujuan dev.

Semua aksi tulis PM memakai `workspaceId` dari sesi; service memanggil
`mutate(fn, workspaceId)` sehingga hanya data workspace itu yang berubah.
`/api/cron/remind` menjalankan penjadwal dan ringkasan untuk semua workspace.

### `forgotPasswordAction` / `updatePasswordAction`

`forgotPasswordAction({email})` memanggil `resetPasswordForEmail` dengan
`redirectTo=<siteUrl>/auth/callback?next=/reset-password` (respons selalu
generik agar tidak membocorkan keberadaan email). `updatePasswordAction`
memvalidasi sesi recovery lalu `updateUser({password})` (min. 6 karakter).

### `renameWorkspaceAction` / `deleteWorkspaceAction`

Hanya PM workspace. Rename mengganti nama workspace; delete menghapus semua
data workspace (people, meetings, tasks, events, approvals) dan workspace demo
`w_demo` dilindungi. Hapus memerlukan konfirmasi teks `HAPUS`.

### Undangan anggota

`createPersonAction` mengirim email Brevo berisi tautan
`/invite/<token>` dengan token HMAC `i.<personId>.<sig>` dan menyimpan
`inviteStatus`/`invitedAt` pada `people`. Halaman `/invite/[token]` meminta
pengguna masuk/daftar dengan email undangan.

### `GET /meetings/[id]/ics`

Mengunduh berkas kalender `text/calendar` untuk rapat online. Waktu WIB
dikonversi ke UTC di `DTSTART`/`DTEND`. 404 bila rapat bukan rapat online.

### `POST /api/meetings/[id]/transcribe-token`

Hanya pengguna login dengan workspace; rapat harus ada di scope workspace itu.
Mengembalikan `{ token, setup }`:

- `token` — token efemeral sekali pakai dari Gemini `auth_tokens` (berlaku untuk
  satu sesi, kedaluwarsa 15 menit, `newSessionExpireTime` 1 menit), dibatasi ke
  model `GEMINI_TRANSCRIBE_MODEL` (default `gemini-transcribe-live-1`), mode
  `TEXT`, `inputAudioTranscription` `id-ID`/`VERBATIM` + `customVocabulary` nama
  anggota aktif (maks. 1.000). `GEMINI_API_KEY` tidak pernah dikirim ke browser.
- `setup` — objek setup yang sama; klien mengirimnya sebagai pesan pertama
  WebSocket `BidiGenerateContentConstrained` (`?access_token=<token>`).

Respons galat: 401 belum login, 404 rapat di luar workspace, 503
`GEMINI_API_KEY` kosong, 502 token gagal dibuat.

### `GET|POST /api/cron/remind`

Header: `Authorization: Bearer <CRON_SECRET>` — format yang dikirim Vercel Cron.
`x-cron-secret` tetap diterima untuk panggilan manual.

Bila `CRON_SECRET` kosong: di produksi route menolak (500, gagal tertutup); di
non-produksi panggilan lokal diizinkan agar mudah dites.

Respons 200:

```json
{
  "proposed": 2,
  "skipped": "",
  "details": [
    "Kirim revisi copy landing page: usul nudge",
    "Rapikan dokumentasi handover: usul escalate"
  ]
}
```

Respons 401 bila secret salah. Respons 200 dengan `proposed: 0` dan
`skipped: "di luar jam kerja"` bila dipanggil di luar 09.00–17.00.

Jadwal Vercel ada di `vercel.json`: `0 9 * * *` (UTC) = 16.00 WIB. Jadwal ini
dipilih agar tetap lolos pemeriksaan jam kerja sebelum perhitungan zona waktu
dipindah ke `Asia/Jakarta`. Setelah perpindahan itu, jadwal harus digeser ke
02.00 UTC (09.00 WIB); catat utang teknis ini di `docs/17` saat perubahan
tersebut dikerjakan.

Sifat: idempoten terhadap usulan yang sudah `pending`; memanggil dua kali tidak
menggandakan.

## Halaman

| Route | Data yang dibaca |
| --- | --- |
| `/` | semua koleksi (ringkasan) |
| `/meetings/new` | — |
| `/meetings/[id]` | satu rapat (termasuk ringkasan), draftnya, tugas hasilnya, direktori orang |
| `/meetings/[id]/catat` | satu rapat di workspace untuk dicatat semua anggota |
| `/tasks` | tugas non-draft, filter dari query `status` |
| `/approvals` | usulan pending dan 5 keputusan terakhir |
| `/audit` | 80 kejadian terbaru |
| `/t/[token]` | satu tugas hasil verifikasi token, plus riwayatnya |

Semua halaman `dynamic = 'force-dynamic'` karena membaca berkas dan waktu
sekarang.

## Kode kesalahan yang dipakai di UI

| Kode | Arti |
| --- | --- |
| `?err=1` di `/meetings/new` | Judul kosong atau transkrip kurang dari 40 karakter |
| `?saved=1` di `/meetings/[id]` | Tugas berhasil diaktifkan |
| `?err=<pesan>` di `/meetings/[id]` | Usulan keyakinan rendah disimpan tanpa dicentang periksa |
| `?done=1` di `/approvals` | Keputusan tersimpan (format lama, tetap didukung) |
| `?sent=1` di `/approvals` | Keputusan tersimpan dan email terkirim |
| `?queued=1` di `/approvals` | Keputusan tersimpan, email belum dikonfigurasi |
| `?failed=1&reason=<pesan>` di `/approvals` | Pengiriman gagal: status tugas **tidak** berubah, usulan tetap menunggu |
| `?updated=1` di `/approvals` | Perpanjangan disetujui, tenggat diperbarui |
| `?invalid=1&reason=<pesan>` di `/approvals` | Subjek atau isi pesan dikosongkan, tidak ada yang dikirim |
| `?rejected=1` di `/approvals` | Usulan ditolak |
| `?stale=1` di `/approvals` | Usulan sudah diproses sebelumnya |
| `?chase=N` di `/approvals` | Penjadwal dijalankan, N usulan baru |
| `?ok=1` di `/t/[token]` | Perubahan anggota tersimpan |
| `?err=<pesan>` di `/t/[token]` | Token tidak valid, tugas sudah ditutup, atau bukti kosong |
