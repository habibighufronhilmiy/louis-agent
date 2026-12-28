# QA Matrix — Louis

Daftar skenario uji end-to-end untuk seluruh fitur rilis final (Auth Supabase,
otorisasi PM, tautan bertoken `m`/`v`, Brevo, ringkasan Senin WIB, perpanjangan
1–7 hari, manajemen tim `/people`, ekspor CSV, manifest PWA, dan rapat online
Jitsi).

> Aturan pengisian: jangan menandai **Lulus (manual/prod)** sebelum skenario
> benar-benar dijalankan. Status `Teruji unit` merujuk ke suite Vitest di `dev`
> (PR #113, #115, #117, #121–#125 sudah digabung; uji manual menunggu rilis).

## Ringkasan status cakupan

| Kode | Area | Cakupan unit test di `dev` | Uji manual / produksi |
| --- | --- | --- | --- |
| QA-01 | Autentikasi (Google, Email/Password, Daftar, Logout, Mode Demo) | `tests/lib/session.test.ts`, `tests/auth/view.test.ts`, `tests/components/nav-items.test.ts` | Siap uji di produksi (PR #115 merged) |
| QA-02 | Otorisasi PM & penolakan non-PM / nonaktif | `tests/lib/session.test.ts`, `tests/app/actions-auth.test.ts` | Siap uji di produksi (PR #115 & #121 merged) |
| QA-03 | Tautan anggota `/t/[token]` peran `m` tanpa login | `tests/lib/token.test.ts`, `tests/tasks/member-actions.test.ts`, `tests/tasks/member-link.test.ts` | Siap uji di produksi |
| QA-04 | Tautan atasan `/t/[token]` peran `v` hanya baca | `tests/lib/token.test.ts`, `tests/tasks/member-actions.test.ts` | Lulus (10 Des 2026, `docs/00`) |
| QA-05 | Email Brevo (`sent`, `send_failed`, `queued`) | `tests/lib/email.test.ts`, `tests/approvals/service.test.ts`, `tests/approvals/notice.test.ts` | Menunggu uji kunci Brevo produksi (`B1`) |
| QA-06 | Ringkasan mingguan Senin WIB (`/api/cron/remind`) | `tests/agent/digest.test.ts`, `tests/lib/cron-auth.test.ts` | Menunggu uji cron produksi hari Senin WIB |
| QA-07 | Perpanjangan tenggat 1–7 hari (default 3) & Gerbang 2 | `tests/tasks/service.test.ts` (termasuk batas 1–7 hari) | Siap uji di produksi (PR #113 & #125 merged) |
| QA-08 | Manajemen anggota `/people` (ubah, peran, nonaktif/aktif) | `tests/people/service.test.ts`, `tests/people/view.test.ts` | Siap uji di produksi (PR #113 & #124 merged) |
| QA-09 | Ekspor CSV (`GET /tasks/export`) | `tests/tasks/export.test.ts` | Siap uji di produksi setelah rilis |
| QA-10 | Manifest PWA & ikon aplikasi | `tests/app/manifest.test.ts` | Siap uji di produksi setelah rilis |

---

## 1. Autentikasi & sesi (`QA-01`)

| ID | Skenario | Prasyarat | Langkah uji | Hasil yang diharapkan | Status |
| --- | --- | --- | --- | --- | --- |
| A-01 | Mode demo terbuka | `NEXT_PUBLIC_SUPABASE_ANON_KEY` kosong | Buka `/`, `/meetings/new`, `/approvals` tanpa login | `getSession()` mengembalikan PM demo (`Dinda Pratiwi`, `isDemo: true`); seluruh aksi tulis tetap berjalan | Teruji unit (`session.test.ts`) |
| A-02 | Login Google OAuth | Env Supabase Auth + Google provider aktif | Buka `/login`, klik **Masuk dengan Google**, selesaikan OAuth | Callback `/auth/callback` menetapkan cookie sesi, mengarah ke `/` dengan nama pengguna di header | Siap uji di produksi (PR #115 merged) |
| A-03 | Login Email & Password valid | Akun terdaftar di Supabase Auth | Buka `/login`, masukkan email + password akun uji PM, submit | Masuk ke `/`, header menampilkan nama + tombol **Keluar** | Siap uji di produksi (PR #115 merged) |
| A-04 | Login kredensial salah | Env Auth aktif | Buka `/login`, masukkan password salah, submit | Tetap di `/login`, tampil pesan galat berbahasa Indonesia tanpa crash | Siap uji di produksi (PR #115 merged) |
| A-05 | Pendaftaran akun baru | Env Auth aktif | Buka `/register`, isi email baru & password, submit | Akun terbuat; bila email belum ada di tabel `people`, `resolveSessionPerson` memetakan sebagai `role: 'member'` (bukan PM) | Teruji unit (`session.test.ts`, `auth/view.test.ts`) / siap uji produksi |
| A-06 | Logout sesi | Pengguna sedang login | Klik **Keluar** di header | Cookie sesi dibersihkan; akses aksi tulis PM kembali ditolak | Siap uji di produksi (PR #115 merged) |

## 2. Otorisasi PM & penolakan non-PM (`QA-02`)

| ID | Skenario | Prasyarat | Langkah uji | Hasil yang diharapkan | Status |
| --- | --- | --- | --- | --- | --- |
| P-01 | PM aktif diizinkan mutasi | Login sebagai email dengan `role: 'pm'` & `active: true` | Buat rapat, ekstrak, setujui Gerbang 1, setujui Gerbang 2, ubah/tambah anggota | `requirePmOrRedirect()` meloloskan aksi; perubahan tersimpan dan tercatat di `/audit` dengan aktor nama PM | Teruji unit (`session.test.ts`, `actions-auth.test.ts`) |
| P-02 | Anggota (`member`) ditolak aksi tulis | Login sebagai email `role: 'member'` | Panggil server action tulis (`createMeetingAction`, `approveDraftsAction`, `decideApprovalAction`, `runChaseAction`, mutasi `/people`) | Aksi diarahkan kembali ke halaman asal dengan banner galat `Masuk sebagai PM untuk ...` dan tidak ada data berubah; UI menampilkan `PmOnlyNotice` sebagai pengganti form (`R3`) | Teruji unit (`actions-auth.test.ts`, `session.test.ts`) / siap uji produksi |
| P-03 | Pengunjung tanpa sesi ditolak aksi tulis | Env Auth aktif, belum login | Kirim request ke server action tulis | Server action redirect ke halaman asal dengan banner galat `Masuk sebagai PM untuk ...` (bukan halaman error Next); tidak ada data yang berubah | Teruji unit (`actions-auth.test.ts`) |
| P-04 | Anggota nonaktif (`active: false`) ditolak | Email ada di `people` dengan `active: false` (meski `role: 'pm'`) | Login lalu akses `getSession()` / `requirePm()` | `resolveSessionPerson` mengembalikan `null`; seluruh aksi tulis ditolak (redirect + banner) | Teruji unit (`session.test.ts`, `session-roles.test.ts`) |
| P-05 | Halaman tugas saya untuk anggota | Login sebagai `member` | Buka `/tasks/mine` dan cek bottom nav ponsel | Menampilkan tugas milik akun tersebut; bottom nav menampilkan tautan **Saya** | Teruji unit (`nav-items.test.ts`, `auth/view.test.ts`) / siap uji produksi |

## 3. Tautan anggota `/t/[token]` & peran `v` hanya baca (`QA-03`, `QA-04`)

| ID | Skenario | Prasyarat | Langkah uji | Hasil yang diharapkan | Status |
| --- | --- | --- | --- | --- | --- |
| T-01 | `/t/*` tetap jalan saat Auth aktif tanpa login | Env Auth aktif, browser incognito (tidak login) | Buka `/t/<token_member>` tugas terbuka | Halaman tugas terbuka (HTTP 200) menampilkan judul, kutipan sumber, kolom bukti, dan tombol aksi tanpa redirect ke `/login` | Siap uji di produksi setelah rilis |
| T-02 | Tutup tugas wajib bukti ≥ 3 karakter | Token `m.<taskId>.<sig>` tugas terbuka | Klik **Selesai** dengan bukti kosong atau `"ok"` (2 huruf), lalu ulangi dengan tautan/catatan ≥ 3 karakter | Pertama ditolak (`Bukti wajib diisi...`); kedua berhasil mengubah status jadi `done` dan mencatat event `closed` | Teruji unit (`member-actions.test.ts`) |
| T-03 | Tandai terhambat memicu usulan eskalasi | Token `m.<taskId>.<sig>` tugas terbuka | Isi alasan, klik **Terhambat**, lalu jalankan penjadwal | Status tugas menjadi `blocked`, event `blocked` tercatat, dan penjadwal mengusulkan `escalate` ke atasan | Teruji unit (`member-actions.test.ts`) |
| T-04 | Token rusak / palsu ditolak | Ubah 1 karakter pada signature token | Buka `/t/<token_rusak>` atau kirim aksi | `verifyTaskToken` mengembalikan `null`; UI menampilkan `Tautan tidak valid` dan data tidak berubah | Teruji unit (`token.test.ts`, `member-actions.test.ts`) & lulus prod (9 Des) |
| T-05 | Tautan atasan peran `v` hanya baca | Token `v.<taskId>.<sig>` (dari email eskalasi) | Buka `/t/<token_view>` dan coba kirim aksi `done` / `blocked` / `extension` | Halaman hanya menampilkan detail tugas dan riwayat tanpa form ubah status; mutasi lewat action ditolak | Teruji unit (`token.test.ts`, `member-actions.test.ts`) & lulus prod (10 Des) |

## 4. Email transaksional Brevo (`QA-05`)

| ID | Skenario | Prasyarat | Langkah uji | Hasil yang diharapkan | Status |
| --- | --- | --- | --- | --- | --- |
| E-01 | Pengiriman berhasil (`sent`) | `BREVO_API_KEY` & `BREVO_FROM` terverifikasi di Brevo | Setujui 1 usulan pengingat/eskalasi di `/approvals` | `POST https://api.brevo.com/v3/smtp/email` (header `api-key`) balas 2xx; outcome `sent`, status tugas berubah (`nudged`/`escalated`), usulan jadi `approved`, event tercatat | Teruji unit (`email.test.ts`, `approvals/service.test.ts`) / uji nyata menunggu env Brevo prod |
| E-02 | Pengiriman gagal (`send_failed`) | `BREVO_API_KEY` terisi tetapi API Brevo balas 4xx/5xx atau network error | Setujui 1 usulan di `/approvals` | Outcome `failed`; event `send_failed` (aktor `louis`) tercatat di audit; **usulan tetap `pending` dan status tugas tidak berubah** agar bisa dicoba ulang | Teruji unit (`email.test.ts`, `approvals/service.test.ts`) |
| E-03 | Mode demo tanpa kunci (`queued`) | `BREVO_API_KEY` kosong | Setujui 1 usulan di `/approvals` | Outcome `queued`; status tugas & audit diperbarui; banner menampilkan pesan jujur bahwa email belum dikonfigurasi dan tercatat di audit & halaman Persetujuan (tanpa menyebut `/inbox`) | Teruji unit (`approvals/service.test.ts`, `notice.test.ts`) |
| E-04 | Tolak usulan (`rejected`) | Ada usulan `pending` | Klik **Tolak** di `/approvals` | Outcome `rejected`; `sendMail` tidak dipanggil; status tugas tidak berubah; event `dropped` tercatat | Teruji unit (`approvals/service.test.ts`) |
| E-05 | Validasi subjek/isi kosong (`invalid`) | Ada usulan `pending` | Kosongkan subjek atau isi pesan lalu klik setujui | Outcome `invalid` (`Subjek tidak boleh kosong` / `Isi pesan tidak boleh kosong`); email tidak terkirim | Teruji unit (`approvals/service.test.ts`) |

## 5. Ringkasan mingguan Senin WIB (`QA-06`)

| ID | Skenario | Prasyarat | Langkah uji | Hasil yang diharapkan | Status |
| --- | --- | --- | --- | --- | --- |
| D-01 | Dilewati di luar hari Senin WIB | Waktu uji Selasa–Minggu WIB (termasuk Minggu 23.59 WIB / Senin 00.00 UTC vs WIB) | Jalankan `runWeeklyDigest` / panggil `/api/cron/remind` dengan Bearer valid | `sent: 0`, `skipped: "bukan hari Senin WIB"`, tidak memanggil Brevo | Teruji unit (`digest.test.ts`) |
| D-02 | Terkirim pada hari Senin WIB | Hari Senin WIB, minimal 1 PM aktif berdomain nyata atau `DIGEST_EMAIL` valid | Jalankan `runWeeklyDigest` / `/api/cron/remind` | Email ringkasan berisi hitungan akurat (`open`, `overdue`, `blocked`, `unassigned`, `doneLastWeek`, `pendingApprovals`) terkirim ke seluruh penerima valid | Teruji unit (`digest.test.ts`) |
| D-03 | Melewati email domain `.test` | Semua PM di seed memakai `@studio.test` dan `DIGEST_EMAIL` kosong | Jalankan `runWeeklyDigest` pada hari Senin WIB | `recipients: []`, `sent: 0`, `skipped: "tidak ada penerima valid"` (mencegah pengiriman nyata ke alamat sintetis) | Teruji unit (`digest.test.ts`) |
| D-04 | Idempoten pada tanggal WIB yang sama | Ringkasan Senin WIB sudah berhasil terkirim sekali | Panggil ulang `runWeeklyDigest` pada hari Senin WIB yang sama | `sent: 0`, `skipped: "sudah dikirim hari ini"`, tanpa duplikasi email | Teruji unit (`digest.test.ts`) |
| D-05 | Proteksi cron tanpa Bearer | `CRON_SECRET` terpasang di produksi | Panggil `GET /api/cron/remind` tanpa header `Authorization: Bearer` | Balas `401 Unauthorized` | Teruji unit (`cron-auth.test.ts`) & lulus prod (8 Des) |

## 6. Perpanjangan tenggat 1–7 hari (`QA-07`)

| ID | Skenario | Prasyarat | Langkah uji | Hasil yang diharapkan | Status |
| --- | --- | --- | --- | --- | --- |
| X-01 | Perpanjangan default (3 hari) | Token `m` tugas terbuka | Ajukan perpanjangan tanpa mengubah jumlah hari | Membuat usulan `extension` di Gerbang 2 dengan `proposedDueDate = +3 hari` (kalender `Asia/Jakarta`); tenggat tugas belum berubah sebelum PM menyetujui | Teruji unit (`tasks/service.test.ts`) & lulus prod (10 Des) |
| X-02 | Perpanjangan fleksibel 1–7 hari | PR #113 (`B4`) & `R4` tergabung | Pilih `1` hari lalu uji `7` hari di `/t/[token]`, kirim | Usulan `extension` menyimpan `proposedDueDate` sesuai `+1` dan `+7` hari lokal WIB | Teruji unit (`tasks/service.test.ts`) / siap uji produksi |
| X-03 | Batas di luar 1–7 hari ditolak | PR #113 (`B4`) tergabung | Kirim nilai `0`, `-1`, `8`, atau bukan angka bulat | Ditolak secara deterministik; tidak membuat usulan `extension` baru | Teruji unit (`tasks/service.test.ts`) |
| X-04 | Persetujuan perpanjangan di Gerbang 2 | Usulan `extension` berstatus `pending` | PM klik setujui di `/approvals` | Outcome `updated`, `task.dueDate` berubah ke `proposedDueDate`, status tugas terbuka menjadi `assigned`, event `extension_approved` tercatat | Teruji unit (`approvals/service.test.ts`) & lulus prod (10 Des) |

## 7. Manajemen anggota `/people` (`QA-08`)

| ID | Skenario | Prasyarat | Langkah uji | Hasil yang diharapkan | Status |
| --- | --- | --- | --- | --- | --- |
| M-01 | Tambah anggota dengan peran | Login PM, PR #113 (`B4`) & `R2` tergabung | Buka `/people`, tambah anggota baru dengan peran `member` atau `pm` | Anggota tersimpan di `people`, tampil di daftar, dan muncul di opsi pemilik Gerbang 1 | Teruji unit / siap uji produksi |
| M-02 | Ubah nama, email, atasan, peran | Login PM, PR #113 & `R2` tergabung | Buka bagian **Ubah** di `/people`, perbarui data lalu simpan | Data anggota diperbarui di penyimpanan; pilihan atasan hanya memuat `activePeople` | Teruji unit / siap uji produksi |
| M-03 | Tolak lingkaran atasan (*manager cycle*) | PR #113 (`B4`) tergabung | Atur atasan A = B ketika B melapor ke A (atau A = A) | Service menolak perubahan dengan pesan galat jelas | Teruji unit (`people/service.test.ts`) |
| M-04 | Nonaktifkan & aktifkan anggota | Login PM, PR #113 & `R2` tergabung | Klik **Nonaktifkan** pada anggota non-PM, lalu **Aktifkan** kembali | Status `active` berubah, ditandai nonaktif di daftar, tidak muncul di pilihan atasan, dan sesi email tersebut ditolak | Teruji unit (`people/service.test.ts`) / siap uji produksi |
| M-05 | Tolak menonaktifkan PM aktif terakhir | Hanya tersisa 1 PM dengan `active: true` | Coba nonaktifkan atau ubah peran PM aktif terakhir menjadi `member` | Ditolak agar sistem tidak terkunci tanpa PM | Teruji unit (`people/service.test.ts`) |

## 8. Ekspor CSV (`QA-09`)

| ID | Skenario | Prasyarat | Langkah uji | Hasil yang diharapkan | Status |
| --- | --- | --- | --- | --- | --- |
| C-01 | Unduh CSV filter valid | Server berjalan (`dev`/prod) | Akses `GET /tasks/export` serta `?status=open`, `overdue`, `done`, `all` | Balas `200`, `Content-Type: text/csv; charset=utf-8`, `Content-Disposition: attachment; filename="tugas-louis.csv"`, `Cache-Control: no-store`, diawali UTF-8 BOM `\uFEFF` | Teruji unit (`export.test.ts`) |
| C-02 | Filter tidak valid ditolak | Server berjalan | Akses `GET /tasks/export?status=invalid` | Balas `400 Bad Request` dengan pesan galat | Teruji unit (`export.test.ts`) |
| C-03 | Escaping koma, kutip, baris baru, dan formula | Tugas berisi `,`, `"`, `\n`, atau diawali `=`, `+`, `-`, `@` | Ekspor ke CSV lalu buka di spreadsheet | Sel dibungkus kutip ganda dengan `""` ter-escape dan awalan formula dinetralkan agar aman di Excel/Sheets | Teruji unit (`export.test.ts`) |
| C-04 | Tombol "Unduh CSV" di `/tasks` | `R4` tergabung | Buka `/tasks`, ganti filter, klik **Unduh CSV** | Mengunduh `tugas-louis.csv` sesuai filter aktif | Siap uji di produksi (PR #125 merged) |

## 9. Manifest PWA (`QA-10`)

| ID | Skenario | Prasyarat | Langkah uji | Hasil yang diharapkan | Status |
| --- | --- | --- | --- | --- | --- |
| W-01 | Endpoint manifest valid | Build/server berjalan | Akses `GET /manifest.webmanifest` | Balas `200`, JSON valid: `short_name: "Louis"`, `display: "standalone"`, `start_url: "/"`, `theme_color: "#0e3b2e"`, `background_color: "#f2f3f0"` | Teruji unit (`manifest.test.ts`) |
| W-02 | Ikon PWA tersedia | Build/server berjalan | Akses `GET /icon-192.png` dan `GET /icon-512.png` | Keduanya balas `200` dengan `image/png` dan tanpa service worker yang menyembunyikan pembaruan data | Teruji unit (`manifest.test.ts`) |
| W-03 | Meta theme-color & Add to Home Screen | Buka aplikasi di Chrome/Android | Periksa `<meta name="theme-color" content="#0e3b2e">` dan dialog *Install / Tambah ke layar utama* | Tema header hijau gelap terbaca konsisten di browser seluler | Siap uji manual di produksi |

## 10. Rapat online Jitsi (QA-11)

| ID | Skenario | Prasyarat | Langkah uji | Hasil yang diharapkan | Status |
| --- | --- | --- | --- | --- | --- |
| O-01 | Buat rapat online | Login PM | Buka `/meetings/online`, isi judul, tanggal, jam, durasi, pilih peserta, submit | Meeting baru dengan `meetingUrl` `https://meet.jit.si/louis-<kode acak>`, status `drafted`, transkrip kosong; halaman rapat menampilkan tombol **Buka ruang online** dan daftar peserta | Teruji unit (`tests/meetings/online.test.ts`) / siap uji produksi |
| O-02 | Unduh kalender `.ics` | Rapat online tersimpan | Buka `GET /meetings/<id>/ics` | Balas `200 text/calendar`; `DTSTART`/`DTEND` dalam UTC sesuai jam WIB dan durasi; `LOCATION` berisi tautan ruang | Teruji unit (`online.test.ts`) / siap uji produksi |
| O-03 | Undangan Brevo & tempel transkrip | `BREVO_API_KEY` aktif (atau kosong untuk mode jujur) | Buat rapat dengan peserta beremail, cek banner status undangan; setelah rapat tempel transkrip ≥ 40 karakter | Dengan kunci: undangan terkirim; tanpa kunci: banner `Undangan tidak dikirim: BREVO_API_KEY kosong`; setelah transkrip tersimpan tombol **Jalankan Louis** muncul | Teruji unit (`online.test.ts`) / siap uji produksi |

---

## Cara memperbarui matrix ini

1. Setelah rilis `dev` → `main`, jalankan seluruh baris berstatus `Siap uji ...`
   pada URL produksi (`https://louis-agent.vercel.app`) memakai akun uji PM dan
   akun uji anggota.
2. Ganti kolom **Status** dengan `Lulus (DD Des 2026)` atau catat temuan baru
   beserta gejala, penyebab, dan nomor PR perbaikannya.
