# 17 Audit Revisi

Catatan temuan dan perbaikan. Ditulis dari pekerjaan nyata, termasuk bug yang
ditemukan oleh test.

## Sudah diperbaiki

**A-01 Zona waktu menggeser tanggal.**
Gejala: `parseDueDate('paling lambat Jumat')` mengembalikan 2026-12-10, bukan
2026-12-11. Penyebab: `toISOString().slice(0,10)` mengubah tengah malam lokal
(WIB) menjadi hari sebelumnya dalam UTC. Dampak: semua tenggat bisa mundur satu
hari, dan eskalasi muncul terlalu cepat.
Perbaikan: `src/lib/date.ts` (`toDateOnly`) memakai komponen tanggal lokal.
Dipakai di fallback, seed, ekstraksi, aksi, dan perpanjangan tugas.

**A-02 Kutipan terlalu pendek lolos pemeriksaan.**
Gejala: `isGrounded('Kirim revisi', transcript)` bernilai benar karena 13 karakter
masih di atas ambang 8. Dampak: model bisa lolos dengan kutipanSetengah kalimat.
Perbaikan: ambang dinaikkan ke 20 karakter setelah normalisasi; test ditambah.

**A-03 Pemilik terbaca dari pembicara, bukan dari yang diminta.**
Gejala: pada "Dinda: Rani, tolong …", pemilik terdeteksi Dinda karena namanya
muncul lebih dulu di prefiks. Perbaikan: prefiks pembicara dibuang sebelum
pencarian; nama di badan kalimat diprioritaskan; pembicara hanya dipakai bila
badan kalimat tidak menyebut nama.

**A-04 Tenggat di masa lalu digeser ke tahun depan.**
Gejala: "tanggal 1 Desember" pada rapat 7 Desember menghasilkan 2027-12-01.
Dampak: tugas yang seharusnya ditandai terlambat justru terlihat jauh di depan.
Perbaikan: tahun tidak lagi digeser otomatis; tenggat lampau ditandai di
`runExtraction` (keyakinan turun 0,15, catatan "sudah lewat").

**A-05 Pengingat H-1 tidak pernah terpicu.**
Gejala: test "mengingatkan sekali saat tenggat besok" gagal. Penyebab: selisih
dihitung dalam milidetik terhadap pukul 17.00, sehingga H-1 terbaca −2 hari.
Perbaikan: selisih dihitung per hari kalender.

**A-06 Server action ganda.**
Gejala: `dropDraftAction` terdefinisi dua kali setelah penyuntingan, dan satu
jalur tidak lagi dipakai karena pembuangan sudah ditangani checkbox di gate 1.
Perbaikan: keduanya dihapus; `dropDraft` di service juga dihapus.

**A-07 Ambang kemiripan terlalu tinggi.**
Gejala: tugas berulang yang jelas ("konfirmasi jadwal shooting ke vendor" vs
"sinta, tolong konfirmasi jadwal shooting ke vendor besok") hanya bernilai 0,57
sehingga tidak ditandai. Perbaikan: ambang 0,5, dengan catatan bahwa keputusan
tetap di manusia dan tanda ini hanya informatif.

**A-08 Data demo bergantung pada tanggal tetap.**
Gejala: setelah beberapa hari, seed tidak lagi punya tugas lewat tenggat sehingga
demo penjadwal kosong. Perbaikan: semua tanggal seed dihitung relatif terhadap
hari ini.

**A-09 Usulan keyakinan rendah bisa ikut disetujui massal.**
Gejala: `docs/05` melarang usulan di bawah 0,6 disetujui massal, tetapi satu
tombol "Setujui & aktifkan" menyimpan semua draft termasuk yang 0,3–0,5.
Penyebab: aturan hanya ditulis di dokumen, tidak ada di kode.
Perbaikan: `src/features/meetings/gate1.ts` (`decideDraft`) menolak seluruh form
bila ada usulan < 0,6 yang disimpan tanpa centang periksa per usulan; form
menahan submit lebih dulu agar suntingan tidak hilang. Test:
`tests/meetings/gate1.test.ts`.

**A-10 Tidak ada keadaan memuat di gerbang 1.**
Gejala: `docs/08` mewajibkan tombol nonaktif dan teks berubah ("Memproses…"),
tetapi tombol mengirim tanpa umpan balik sehingga pengguna bisa menekan dua kali
dan tidak tahu ekstraksi sedang berjalan.
Perbaikan: `src/components/submit-button.tsx` memakai `useFormStatus`;
dipakai di ekstraksi, gerbang 1, penjadwal, dan gerbang 2.

**A-11 Hasil keputusan gerbang 2 dibuang dan kutipan sumber tidak tampil.**
Gejala: setelah menyetujui pengingat, halaman selalu menampilkan "Keputusan
tersimpan." walau email gagal terkirim; dan reviewer tidak bisa melihat kalimat
transkrip yang menjadi dasar usulan.
Penyebab: `decideApprovalAction` mengabaikan nilai balik `decideApproval`, dan
halaman `/approvals` tidak merender `task.quote`.
Perbaikan: `decideApproval` mengembalikan `outcome` (`sent`/`queued`/`failed`/
`rejected`/`stale`); `src/features/approvals/notice.ts` memetakan hasil ke banner
(`error` untuk gagal kirim, `warn` untuk mode demo atau usulan basi). Halaman
kini menampilkan kutipan, pemilik, tenggat, dan keyakinan rendah di samping
tombol setuju (`docs/08` prinsip 2). Test: `tests/approvals/notice.test.ts`.

**A-12 Perpanjangan tanpa tenggat memakai tanggal yang salah.**
Gejala: tugas tanpa `dueDate` yang diminta perpanjangan antara pukul 00.00–06.59
WIB mendapat tenggat yang mundur sehari. Penyebab pertama: basis tanggal diambil
dari `toISOString().slice(0,10)` di `src/features/tasks/service.ts`. Perbaikan
pertama: basis memakai `today()` dari `src/lib/date.ts`. Namun `today()` masih
memakai komponen tanggal lokal server; di Vercel yang berjalan UTC, pukul
00.00–06.59 WIB masih terbaca sebagai tanggal kemarin. Perbaikan lanjutan:
`today()` memakai `toDateOnlyInJakarta()` sehingga selalu tanggal Asia/Jakarta.
Test: `tests/tasks/service.test.ts` memakai instant UTC tanpa mem-mock
`today()`, dan `tests/lib/date.test.ts` menguji batas 17.00 UTC.

**A-13 Email eskalasi menghitung hari dari pukul 17.00, bukan kalender.**
Gejala: pada hari terlambat ke-2 sebelum pukul 17.00, `decide` sudah mengusulkan
eskalasi tetapi email menulis "1 hari". Penyebab: `lateDays` di `chase.ts`
memakai `dueEndOfDay` (17.00), sedangkan `decide` memakai selisih tanggal
kalender. Perbaikan: `lateDaysFor` di `policy.ts` dipakai kedua jalur;
`dueEndOfDay` dihapus. Perbaikan lanjutan: tanggal due dan tanggal hari ini
dihitung di `Asia/Jakarta`, bukan komponen lokal server; test memakai instant
dini hari WIB. Test: `tests/agent/chase.test.ts` dan
`tests/agent/policy.test.ts`.


**A-14 Status `overdue` dihapus dari tipe.**
Gejala: tipe menyediakan `overdue`, tetapi tidak ada kode yang menulisnya; UI
menurunkan keterlambatan dari tanggal. Perbaikan: `overdue` dihapus dari
`TaskStatus`, `OPEN_STATUSES`, `CHASEABLE`, label status, dan constraint
`tasks_status_check` lewat migrasi `0002`; sebelum constraint diganti, baris
`overdue` lama dipindahkan ke `assigned` (atau `approved` bila tanpa pemilik).
Keterlambatan tetap ditampilkan lewat `isOverdue`. Test: typecheck dan test
status tugas yang sudah ada.

**A-15 Status `approved` membingungkan untuk tugas tanpa pemilik.**
Gejala: tugas tanpa pemilik disimpan dengan status `approved`, padahal artinya
"disetujui tetapi belum ditugaskan". Perbaikan: status diganti menjadi
`unassigned` di `TaskStatus`, label, gerbang 1, dan constraint
`tasks_status_check` lewat migrasi `0003`; data lama diperbarui. Data JSON lokal
direset lewat `npm run seed` karena tidak ikut migrasi SQL. Test:
`tests/meetings/unassigned.test.ts`.

**A-16 Jam kerja mengikuti jam server, bukan WIB.**
Gejala: `withinWorkHours` memakai `Date.getHours()`, sehingga di Vercel (UTC)
pemeriksaan 09.00–17.00 berarti 16.00–24.00 WIB. Perbaikan: jam dihitung di
`Asia/Jakarta` dengan `Intl.DateTimeFormat`; test memakai instan UTC. Test:
`tests/agent/policy.test.ts` dan `tests/agent/chase.test.ts`.

**A-17 Tautan halaman anggota hilang dari `/tasks`.**
Gejala: setelah redesign, `/tasks` hanya merender baris teks sehingga juri tidak
punya jalan membuka `/t/<token>` dari UI, padahal README langkah 6 menyuruh
menyalin tautan tugas. Penyebab: `src/app/tasks/page.tsx` berhenti memanggil
`signTaskToken`; tidak ada test yang menjaga tautan itu. Perbaikan:
`src/features/tasks/member-link.ts` menandatangani tautan hanya untuk tugas
terbuka (status di `OPEN_STATUSES`), `/tasks` menampilkan tombol teks **Buka
tautan anggota** dengan `aria-label` berisi judul tugas. Test:
`tests/tasks/member-link.test.ts`.

**A-18 Banner gerbang 2 menunjuk halaman yang tidak ada.**
Gejala: banner mode demo menulis "tercatat di audit dan inbox", padahal `/inbox`
mengembalikan 404 sehingga pengguna mencari halaman yang tidak ada. Penyebab:
frasa disalin dari rancangan awal sebelum route final. Perbaikan: pesan di
`src/features/approvals/notice.ts` menunjuk **halaman Persetujuan** (tempat daftar
*Keputusan terakhir*), README langkah 5 disesuaikan. Test:
`tests/approvals/notice.test.ts`.

**A-19 Pengingat tidak membawa tautan tugas.**
Gejala: `runChase` menyusun badan email sendiri, sehingga `nudgeEmail` yang
berisi tautan tidak pernah dipakai dan anggota tidak bisa menandai selesai dari
email.
Perbaikan: `chase.ts` memakai `nudgeEmail`; test memastikan badan pesan memuat
`/t/m.`.

**A-20 Atasan menerima tautan milik pemilik.**
Gejala: email eskalasi memakai tautan yang sama dengan pengingat, jadi atasan
bisa menutup tugas atas nama pemilik.
Perbaikan: token membawa peran (`m`/`v`). Tautan `v` hanya membaca; server
menolak peran `v` untuk mengubah status.

**A-21 Status tugas maju sebelum email terkirim.**
Gejala: `decideApproval` menulis status `nudged` lebih dulu, lalu mengirim
email. Kalau pengiriman gagal, tugas tetap tercatat sudah ditagih.
Perbaikan: kirim dulu, baru ubah status. Kegagalan hanya mencatat `send_failed`;
status dan usulan tidak berubah sehingga bisa dicoba lagi.

**A-22 Perpanjangan langsung mengubah tenggat.**
Gejala: tombol "Butuh 3 hari lagi" menulis `dueDate` tanpa persetujuan.
Perbaikan: perpanjangan menjadi usulan `extension` dengan `proposedDueDate`;
tenggat baru ditulis setelah PM menyetujui.

**A-23 Pemilik tak dikenal dan tanggal relatif menurunkan recall.**
Gejala: pada `06-nama-ambigu.txt` model membuang tugas yang pemiliknya tidak ada
di direktori; pada dataset 15 kasus, presisi 0,96, recall 0,923, akurasi tanggal
0,652, dan satu positif palsu pada rapat tanpa komitmen.
Penyebab: aturan prompt hanya menyebut pemilik dari daftar peserta tanpa
petunjuk menjaga tugas tetap keluar; frasa tanggal relatif tidak dipetakan ke
selisih hari; keluaran model tidak deterministik.
Perbaikan: prompt (`src/lib/ai/router.ts`) kini meminta tugas tetap dikeluarkan
dengan `owner_name: null`, mengirim nama hari ini dan selisih hari untuk
`besok`/`lusa`/`minggu depan`/nama hari/`akhir bulan`, mengecualikan pertanyaan
dan janji samar, dan memakai `temperature: 0`. Test kontrak prompt ada di
`tests/ai/router.test.ts`. Hasil `npm run eval` 17 Des 2026: presisi 1,000,
recall 1,000, pemilik 1,000, tanggal 1,000, kutipan sah 1,000 pada 15 kasus
sintetis (26 tugas).

**A-24 Koneksi token efemeral Live API ditolak tanpa pesan setup.**
Gejala: WebSocket ke `BidiGenerateContentConstrained` dengan token efemeral
langsung ditutup kode 1007 dengan pesan `setup must be the first message and
only the first`, walau token sudah membawa `bidiGenerateContentSetup`.
Penyebab: klien tetap wajib mengirim pesan `setup` sebagai pesan pertama pada
endpoint constrained. Perbaikan: route `/api/meetings/[id]/transcribe-token`
mengembalikan `token` + `setup` yang sama; klien mengirim `{ setup }` setelah
`onopen` dan menunggu `setupComplete` sebelum mengalirkan audio. Diuji lokal
end-to-end (Playwright + WAV TTS sintetis): transkrip `id-ID` masuk benar dan
tersimpan bersama ringkasan. Sesi Live dibatasi 10 menit, jadi klien memutar
sesi baru tiap 9 menit dan menyambung ulang maksimal 3 kali. Shortcut:
`ScriptProcessorNode` (usang tetapi masih didukung) dipakai untuk menangkap PCM;
ganti ke `AudioWorklet` bila browser menghentikan dukungannya.

## Temuan yang belum ditutup

**B-02 `approved` dipakai untuk tugas tanpa pemilik.**
Semantiknya "disetujui tapi belum ditugaskan". Nama status kurang tepat. Rencana:
ganti menjadi `unassigned` saat migrasi ke Postgres.

**B-03 Penghitung pengingat memakai `events`.**
Jumlah pengingat 7 hari terakhir dihitung dari kejadian bertipe `nudged`. Ini
benar, tetapi akan lebih murah dengan kolom `last_nudge_at` + indeks. Catat
sebagai optimisasi, bukan bug.

**B-04 Penyimpanan JSON tidak aman lintas proses.**
Diketahui sejak awal; jalur keluar sudah disiapkan di `docs/06`. Prioritas
tertinggi sebelum deploy publik.

**B-05 Belum ada autentikasi.**
`src/lib/session.ts` berisi satu pengguna tetap. Semua orang yang membuka aplikasi
bisa menyetujui pengingat. Wajib diselesaikan sebelum dipakai di luar demo.

## Aturan audit berikutnya

Setiap perubahan perilaku wajib menambah satu baris di sini: gejala, penyebab,
perbaikan. Tujuannya supaya saat juri bertanya "apa yang pernah salah", jawabannya
konkret.
