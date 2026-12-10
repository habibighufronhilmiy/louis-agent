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

**A-12 Pengingat tidak membawa tautan tugas.**
Gejala: `runChase` menyusun badan email sendiri, sedangkan `nudgeEmail` yang
berisi tautan tidak pernah dipanggil. Anggota tidak bisa menandai selesai dari
email.
Perbaikan: `chase.ts` memakai `nudgeEmail`; test memastikan badan pesan memuat
`/t/m.`.

**A-13 Atasan memakai tautan milik pemilik.**
Gejala: email eskalasi memuat tautan yang sama dengan pengingat, jadi atasan
bisa menutup tugas atas nama pemilik.
Perbaikan: token membawa peran (`m` untuk pemilik, `v` untuk atasan). Tautan `v`
hanya menampilkan halaman baca dan ditolak oleh server action.

**A-14 Status tugas maju sebelum email terkirim.**
Gejala: `decideApproval` mengubah status menjadi `nudged` lebih dulu, lalu
mengirim email. Kalau gagal, tugas tetap terlihat sudah ditagih.
Perbaikan: kirim dulu, ubah status setelahnya. Kegagalan hanya mencatat
`send_failed`; status dan usulan tidak berubah sehingga bisa dicoba lagi.

**A-15 Jam kerja memakai jam server, bukan WIB.**
Gejala: di Vercel (UTC), penjadwal pada 10.00 WIB dianggap di luar jam kerja.
Perbaikan: `withinWorkHours` dan perhitungan tenggat memakai `Asia/Jakarta`
lewat `Intl`; test dibangun dari instan UTC agar tidak bergantung zona mesin.

**A-16 Perpanjangan langsung mengubah tenggat.**
Gejala: tombol "Butuh 3 hari lagi" menulis `dueDate` tanpa persetujuan, jadi
pemilik bisa memperpanjang tanpa batas.
Perbaikan: perpanjangan menjadi usulan `extension` dengan `proposedDueDate`;
tenggat baru ditulis setelah PM menyetujui.

## Temuan yang belum ditutup

**B-01 Status `overdue` tidak pernah ditulis.**
Tipe menyediakan `overdue`, tetapi kode tidak pernah menetapkannya; UI memakai
`isOverdue()` untuk tampilan. Dampak: tidak salah secara perilaku, tetapi bisa
membingungkan saat juri membaca tipe. Rencana: hapus dari tipe, atau tulis saat
`runChase` berjalan. Pilih salah satu sebelum final.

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

**B-06 `dueEndOfDay` hanya dipakai test.**
Fungsi ini tersisa dari versi perhitungan sebelumnya. Rencana: hapus atau pakai
kembali saat memindahkan perhitungan tenggat ke kode. Jangan biarkan menganggur.

## Aturan audit berikutnya

Setiap perubahan perilaku wajib menambah satu baris di sini: gejala, penyebab,
perbaikan. Tujuannya supaya saat juri bertanya "apa yang pernah salah", jawabannya
konkret.
