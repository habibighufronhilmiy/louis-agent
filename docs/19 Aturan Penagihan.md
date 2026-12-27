# 19 Aturan Penagihan

Katalog aturan yang dijalankan kode. Semua ada di `src/features/agent/policy.ts`
dan `chase.ts`, dan masing-masing punya test di `tests/agent/`.

## R-01 Hanya tugas aktif yang ditagih

Status yang boleh ditagih: `assigned`, `nudged`.
Tidak ditagih: `draft`, `unassigned` (tanpa pemilik), `escalated`, `done`,
`dropped`. Keterlambatan diturunkan dari tanggal, bukan status tersimpan.
Uji: `policy.test.ts` — "menghormati status yang sudah selesai, dibuang, atau
masih draft".

## R-02 Maksimal dua pengingat per tugas per tujuh hari

Dihitung dari kejadian `nudged` dalam 7 × 24 jam terakhir.
Kalau tercapai, tidak ada usulan baru sampai jendela bergeser.
Uji: "tidak mengusulkan apa pun saat batas pengingat mingguan tercapai".

## R-03 Hanya di dalam jam kerja

Default 09.00–17.00 WIB (`Asia/Jakarta`), bukan jam server. Di luar itu,
penjadwal berhenti dan mengembalikan `skipped: "di luar jam kerja"`.
Pengecualian: mode demo di `/approvals` (checkbox "abaikan jam kerja").
Uji: "diam di luar jam kerja".

## R-04 Pengingat pertama saat H-1

Kalau tenggat besok dan belum pernah diingatkan, usulkan pengingat.
Uji: "mengingatkan sekali saat tenggat besok".

## R-05 Pengingat saat tenggat baru lewat

Kalau tenggat sudah lewat dan belum pernah diingatkan, usulkan pengingat
(sebelum mempertimbangkan eskalasi).
Uji: "mengingatkan saat tenggat baru lewat dan belum pernah diingatkan".

## R-06 Eskalasi setelah lewat dua hari dan sudah diingatkan

Syarat keduanya wajib: `lateDays >= 2` **dan** `reminderCount >= 1`.
`lateDays` dihitung dari tanggal kalender `Asia/Jakarta`.
Tujuan: memberi kesempatan satu pengingat sebelum menaikkan ke atasan.
Uji: "mengusulkan eskalasi setelah lewat dua hari dan sudah diingatkan".

## R-07 Tugas tanpa tenggat ditagih setelah tiga hari

Dihitung dari `createdAt`. Hanya sekali (`reminderCount === 0`).
Uji: "mengingatkan tugas tanpa tenggat setelah tiga hari".

## R-08 Terhambat naik ke manusia, bukan ditagih lagi

Status `blocked` langsung menghasilkan usul eskalasi, tanpa menunggu tenggat.
Alasan: menagih orang yang sudah bilang terhambat hanya menambah hambatan.
Uji: "menaikkan tugas yang dilaporkan terhambat ke manusia".

## R-09 Eskalasi diarahkan ke atasan

Penerima eskalasi: `managerId` pemilik tugas. Kalau tidak ada, ke pemiliknya
sendiri. Kalau email kosong, usulan dilewati dan dicatat di `details`.
Uji: `chase.test.ts` — "mengarahkan eskalasi ke atasan", "melewati tugas tanpa
email pemilik".

## R-10 Satu usulan pending per tugas per jenis

Kalau sudah ada usulan `nudge` atau `escalate` yang menunggu, jangan buat lagi.
Mencegah inbox penuh saat penjadwal dipanggil berkali-kali.
Uji: "tidak menggandakan usulan yang masih menunggu".

## R-11 Penjadwal tidak pernah mengirim

`runChase` hanya menulis baris `approvals` dan kejadian audit. Pengiriman hanya
terjadi di `decideApproval`, setelah manusia menekan setuju.
Uji: "membuat usulan, bukan mengirim".

## R-12 Tugas hanya ditutup pemilik, dengan bukti

`submitTaskStatus` menolak `done` bila bukti kurang dari 3 karakter, dan menolak
bila tugas sudah tidak aktif.
Uji: `tests/lib` dan alur manual; tambahkan test khusus service saat migrasi
penyimpanan.

## R-13 Perpanjangan harus disetujui

Pemilik mengajukan usulan `extension` berisi `proposedDueDate` (+1 sampai +7
hari, default 3 hari). Tenggat
**tidak berubah** sampai PM menyetujuinya di gerbang 2. Setelah disetujui,
`dueDate` ditulis dan status kembali `assigned`. Permintaan ganda yang masih
pending ditolak. Tanpa tenggat, basisnya tanggal Asia/Jakarta hari ini
(`today()`), bukan UTC. `reminderCount` tidak direset.

## R-15 Jam kerja WIB

`withinWorkHours` memakai `Asia/Jakarta`, bukan jam server. Vercel berjalan di
UTC, jadi tanpa ini penjadwal melewatkan pagi hari kerja. Perhitungan hari
terlambat juga memakai kalender Jakarta.

## R-16 Tautan pemilik dan tautan atasan berbeda

Pengingat memuat tautan `m` (pemilik, bisa mengubah status). Eskalasi memuat
tautan `v` (atasan, hanya membaca). Menutup tugas tetap hanya milik pemilik.
Uji: `token.test.ts`, `chase.test.ts`, `member-actions.test.ts`.

## R-14 Tidak ada tugas dari kalimat tanya

Ekstraksi fallback membuang kalimat yang mengandung "?". Model diinstruksikan
hanya mengambil komitmen.
Uji: `fallback.test.ts` — "mengambil komitmen, bukan pertanyaan".

## Ringkasan konstanta

```ts
POLICY = {
  workStartHour: 9,
  workEndHour: 17,
  maxNudgesPerWeek: 2,
  escalateAfterDays: 2,
}
```

Perubahan konstanta ini wajib disertai pembaruan dokumen dan test.
