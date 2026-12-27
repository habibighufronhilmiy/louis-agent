# 04 Fitur & Alur Pengguna

## Daftar layar

| Route | Untuk siapa | Isi |
| --- | --- | --- |
| `/` | PM | Angka ringkas, tugas yang perlu perhatian, daftar rapat |
| `/meetings/new` | PM | Form judul, tanggal, transkrip; tautan ke rapat online |
| `/meetings/online` | PM | Form rapat online: judul, tanggal, jam WIB, durasi, peserta |
| `/meetings/[id]/ics` | Publik | Unduhan berkas kalender `.ics` untuk rapat online |
| `/meetings/[id]` | PM | Jejak agen, tombol ekstraksi, gate 1, tugas hasil rapat |
| `/tasks` | PM | Filter semua/terbuka/lewat tenggat/selesai |
| `/approvals` | PM | Gate 2, tombol jalankan penjadwal |
| `/audit` | PM | Kronologi kejadian |
| `/t/[token]` | Anggota tim | Satu tugas, tiga aksi, bukti, riwayat |

## Status tugas

```
draft ──approve──► assigned ──nudge disetujui──► nudged
  │                   │                            │
  │                   └──due lewat────────────────►│
  └──drop──► dropped   blocked ──usul eskalasi──► escalated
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
5. Setelah rapat, PM menempel transkrip di halaman rapat, lalu menjalankan
   ekstraksi seperti biasa. Batasan: Jitsi publik berarti siapa pun yang punya
   tautan bisa masuk; rekaman tidak otomatis menjadi transkrip.

## Alur PM: menagih

1. Cron berjalan harian, atau PM menekan **Jalankan penjadwal** di `/approvals`.
2. Usulan muncul: jenis (pengingat/eskalasi), penerima, subjek, isi.
3. PM membaca, mengedit kalau perlu, lalu **Setujui & kirim** atau **Tolak**.
4. Status tugas berubah: `nudged` (pengingat) atau `escalated`.
5. Semua tercatat di `/audit`.

## Alur anggota

1. Menerima email berisi tautan `/t/<token>`.
2. Melihat judul, tenggat, kutipan asal, dan riwayat.
3. Memilih salah satu:
   - **Selesai** — wajib mengisi bukti; status menjadi `done`.
   - **Terhambat** — status menjadi `blocked`; penjadwal berikutnya mengusulkan
     eskalasi, bukan menagih lagi.
   - **Butuh 3 hari lagi** — tenggat digeser tiga hari, kejadian dicatat.
4. Perubahan langsung terlihat oleh PM.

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
