# 04 Fitur & Alur Pengguna

## Daftar layar

| Route | Untuk siapa | Isi |
| --- | --- | --- |
| `/` | PM | Angka ringkas, alur empat tahap, tugas yang perlu perhatian, daftar rapat |
| `/meetings/new` | PM | Form judul, tanggal, transkrip (contoh `?sample=1`); tautan ke rapat online |
| `/meetings/online` | PM | Form rapat online: judul, tanggal, jam WIB, durasi, peserta |
| `/meetings/[id]/ics` | Publik | Unduhan berkas kalender `.ics` untuk rapat online |
| `/meetings/[id]` | PM | Ringkasan rapat, jejak agen, tombol ekstraksi, gate 1, tugas hasil rapat |
| `/meetings/[id]/catat` | Semua anggota (login) | Catat rapat langsung (mikrofon/audio tab), transkrip live yang bisa diedit, simpan + ringkasan |
| `/tasks` | PM | Filter semua/terbuka/lewat tenggat/selesai, tombol tautan anggota, ekspor CSV (`/tasks/export`) |
| `/tasks/[id]` | PM | Detail, sunting judul/pemilik/tenggat, dan pembatalan tugas |
| `/tasks/mine` | Anggota (login) | Daftar tugas milik akun yang sedang masuk + daftar rapat workspace untuk dicatat (PR #115) |
| `/approvals` | PM | Gate 2 (pengingat, eskalasi, perpanjangan), tombol jalankan penjadwal |
| `/people` | PM | Direktori tim, tambah/ubah/nonaktifkan anggota dan peran |
| `/audit` | PM | Kronologi kejadian |
| `/login`, `/register` | Semua | Masuk (Google / email+password) dan daftar akun; callback `/auth/callback` |
| `/onboarding` | Pengguna login tanpa workspace | Buat workspace baru (otomatis jadi PM) atau tunggu diundang PM lain |
| `/invite/[token]` | Publik | Halaman undangan tim bertoken; mengarahkan login/daftar dengan email yang diundang |
| `/forgot-password`, `/reset-password` | Semua | Minta tautan reset dan buat kata sandi baru (Supabase Auth) |
| `/settings` | PM | Ganti nama workspace atau hapus workspace (konfirmasi ketik HAPUS) |
| `/t/[token]` | Anggota (`m`) / Atasan (`v`) | Satu tugas tanpa login: peran `m` mengubah status dengan bukti; peran `v` hanya baca |

## Status tugas

```
draft ──approve (berpemilik)──► assigned ──nudge disetujui──► nudged
  │     ──approve (kosong)────► unassigned                       │
  │                                                              ▼
  └──drop──► dropped            blocked ──usul eskalasi──► escalated
                                                   done ◄──bukti dari pemilik
```

Keterlambatan bukan status tersimpan. UI menurunkannya dari tanggal
(`isOverdue`), sehingga status tetap menunjukkan tindakan terakhir yang sah.

## Alur PM: dari rapat ke tugas

1. Buka **Rapat baru**, isi judul dan tempel transkrip, simpan.
2. Halaman rapat muncul dengan tombol **Jalankan Louis**.
3. Setelah diproses, muncul dua blok: **Jejak agen** (empat langkah) dan
   **Gerbang 1** berisi daftar usulan.
4. Tiap baris menampilkan kutipan sumber, pilihan pemilik, tanggal, skor
   keyakinan, dan tanda berulang.
5. PM mengubah atau membuang, lalu **Setujui & aktifkan**.
6. Tugas pindah ke `/tasks` dengan status `assigned`.

## Alur workspace self-serve

Louis adalah aplikasi publik. Semua halaman pengelola (`/`, `/tasks`,
`/approvals`, `/people`, `/audit`, `/meetings/*`) wajib login; halaman anggota
`/t/[token]` dan `/login`/`/register` tetap terbuka.

1. Pengguna baru mendaftar/masuk dengan Google atau email/password.
2. Jika emailnya belum terdaftar di tim mana pun, ia diarahkan ke `/onboarding`
   dan dapat membuat workspace baru (nama tim/perusahaan) — otomatis menjadi
   **PM** di workspace itu tanpa persetujuan dev.
3. Jika emailnya sudah diundang PM (ditambahkan di `/people` workspace tujuan),
   ia langsung masuk sebagai anggota dan diarahkan ke `/tasks/mine`.
4. Setiap workspace terisolasi: PM hanya melihat people, rapat, tugas, approval,
   dan audit workspace-nya sendiri. Satu email hanya terdaftar di satu workspace.
5. PM dapat menambah anggota dengan email; bila Brevo aktif, email undangan
   dikirim berisi tautan `/invite/<token>` bertanda tangan HMAC dan status
   pengiriman (`sent`/`failed`/`skipped`) tampil di daftar Tim. Anggota hanya
   melihat `/tasks/mine` dan tautan `/t/*`; halaman pengelola mengarahkannya
   kembali ke `/tasks/mine`.
6. PM dapat mengganti nama workspace atau menghapusnya di `/settings` (workspace
   demo `w_demo` dilindungi). Pengguna yang lupa kata sandi memakai
   `/forgot-password` → tautan email → `/reset-password`.

## Alur PM: rapat online

1. Dari `/meetings/new` atau langsung ke `/meetings/online`, PM mengisi judul,
   tanggal, jam mulai (WIB), durasi (30/60/90/120 menit), dan memilih peserta
   aktif dari direktori Tim.
2. Louis membuat ruang Jitsi Meet publik dengan kode acak
   (`https://meet.jit.si/louis-<kode>`) dan menyimpannya sebagai rapat `drafted`
   tanpa transkrip.
3. Bila `BREVO_API_KEY` aktif, undangan berisi jadwal, tautan ruang, dan tautan
   `.ics` dikirim ke email peserta. Tanpa kunci, tautan tetap tampil di halaman
   rapat untuk dibagikan manual (status undangan jujur ditampilkan).
4. Peserta bergabung lewat tombol **Buka ruang online** atau kalender masing-masing
   (**Unduh kalender (.ics)**).
5. Setelah rapat, PM dapat mencatat rapat langsung (lihat bagian berikut) atau
   menempel transkrip di halaman rapat lalu menjalankan ekstraksi. Batasan:
   Jitsi publik berarti siapa pun yang punya tautan bisa masuk.

## Alur mencatat rapat langsung (semua anggota)

1. Dari halaman rapat (PM) atau bagian **Rapat workspace** di `/tasks/mine`
   (anggota), buka `/meetings/[id]/catat`. Hanya rapat di workspace sendiri yang
   bisa dibuka.
2. Pilih sumber audio:
   - **Mikrofon (rapat tatap muka)** — menampilkan peringatan wajib memakai
     speaker, bukan headphone, agar suara peserta rapat online ikut tertangkap.
   - **Audio tab (rapat online)** — Chrome/Edge desktop meminta berbagi tab;
     centang **Bagikan audio tab** (video layar tidak direkam).
3. Tekan **Mulai mencatat**. Browser mengirim audio 16 kHz ke Gemini Transcribe
   Live 1 lewat token efemeral dari server; transkrip final masuk langsung dan
   bisa diedit. Sesi disambung ulang otomatis tiap 9 menit (batas 10 menit).
4. Bila Gemini tidak tersedia, mode mikrofon jatuh ke Web Speech API browser
   (tetap dengan peringatan speaker); audio tab atau browser tanpa dukungan
   menampilkan pesan untuk mengetik manual.
5. **Stop & selesaikan** lalu **Simpan, rangkum & jalankan Louis**: transkrip
   disimpan, ringkasan otomatis dibuat (Gemini → fallback deterministik), dan
   untuk rapat yang belum disetujui ekstraksi dijalankan. Semua usulan tetap
   draft di Gerbang 1 dan hanya PM yang bisa menyetujuinya. Untuk rapat yang
   sudah `approved`, transkrip/ringkasan diperbarui tanpa mengubah tugas.
6. Transkrip sebelumnya dimuat di kotak teks; hasil rekaman baru ditambahkan di
   belakangnya (hapus dulu bila ingin mulai kosong).

## Alur PM: menagih

1. Cron berjalan harian (termasuk ringkasan mingguan setiap Senin WIB), atau PM
   menekan **Jalankan penjadwal** di `/approvals`.
2. Usulan muncul: jenis (pengingat/eskalasi/perpanjangan), penerima, kutipan
   sumber, subjek, dan isi.
3. PM membaca, mengedit kalau perlu, lalu **Setujui dan kirim** atau **Tolak**.
4. Email dikirim lewat Brevo terlebih dahulu sebelum status tugas berubah; bila
   gagal kirim (`send_failed`), usulan tetap `pending` agar bisa dicoba ulang.
5. Jika berhasil (atau mode demo tanpa kunci Brevo), status tugas berubah
   (`nudged`, `escalated`, atau tenggat baru `extension_approved`) dan tercatat
   di `/audit`.

## Alur anggota

1. Menerima email berisi tautan `/t/<token>` (peran `m` untuk pemilik tugas;
   eskalasi mengirim tautan peran `v` hanya baca untuk atasan).
2. Melihat judul, tenggat, kutipan asal, dan riwayat tanpa perlu login.
3. Untuk peran `m`, memilih salah satu:
   - **Selesai** — wajib mengisi bukti minimal 3 karakter; status menjadi `done`.
   - **Terhambat** — status menjadi `blocked`; penjadwal berikutnya mengusulkan
     eskalasi, bukan menagih lagi.
   - **Ajukan perpanjangan** — membuat usulan `extension` (default 3 hari;
     rentang 1–7 hari pada pembaruan lanjutan) yang menunggu persetujuan PM di
     Gerbang 2 sebelum tenggat berubah.
4. Perubahan langsung terlihat oleh PM dan tercatat di `/audit`.

## Jejak agen

Empat langkah yang selalu dicatat, dalam urutan:

1. `transcript.extract_tasks` — jumlah usulan lolos/ditolak dan sumber (model
   atau fallback).
2. `people.search` — nama yang belum pasti.
3. `calendar.check` — tenggat lampau atau akhir pekan.
4. `tasks.similar` — pasangan tugas yang dianggap berulang.

Tujuannya bukan hiasan: ini bukti bahwa agen bekerja dengan tool, bukan
menghasilkan teks sekali jadi.

## Keadaan kosong dan gagal

- Tidak ada tugas terbuka: "Tidak ada tugas terbuka. Mulai dari rapat baru."
- Tidak ada usulan tagih: "Louis hanya menagih saat aturan terpenuhi."
- Transkrip terlalu pendek: kembali ke form dengan pesan.
- Token salah: halaman "Tautan tidak valid" tanpa membocorkan data.
- Bukti kosong saat menandai selesai: pesan "Bukti wajib diisi".
- Model gagal: usulan tetap muncul dari fallback dengan keyakinan lebih rendah
  dan chip peringatan.
