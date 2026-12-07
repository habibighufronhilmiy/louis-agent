# 09 Timeline & Pembagian Tugas

## Peran

| Orang | Peran | Bagian yang harus dikuasai saat tanya jawab |
| --- | --- | --- |
| **Habibi** | Ketua, agen AI | Skema keluaran, rantai model, grounding, aturan keyakinan, alasan model tidak dipakai untuk tanggal |
| **Bryant** | Backend, infrastruktur | Penyimpanan, token, cron, idempotensi, audit, deploy |
| **Radit** | Frontend | Gate 1 dan 2, keputusan UX, aksesibilitas, halaman anggota |
| **Rafli** | Data, QA, materi | Seed sintetis, test, skrip video, poster, bagian masalah dan dampak |

Aturan: setiap orang menulis satu bagian proposal untuk bidangnya. Kalau ada yang
tidak bisa menjelaskan bagiannya saat latihan, pembagiannya yang salah.

## Tenggat eksternal

- **9 Des 2026** — pendaftaran early bird ditutup (Rp69.000/tim).
- **6 Jan 2027, 23.59 WIB** — semua karya dikunci.
- **11 Jan 2027** — pengumuman finalis.
- **16 Jan 2027** — pitch deck finalis.
- **17 Jan 2027** — presentasi dan live demo.
- **30 Jan 2027** — awarding.

## Jadwal kerja

**7–9 Des — administrasi.** Daftar, bayar, KTM tiap anggota, bukti follow
@gdgoc.ipb, twibbon, nama tim. Tanpa ini semuanya berhenti.

**10–16 Des — fondasi.** Skema data final, seed sintetis, semua tool sebagai
fungsi yang bisa dipanggil, deploy pertama ke Vercel. Target: aplikasi bisa
menampilkan daftar tugas palsu dari penyimpanan.

**17–23 Des — inti (tidak boleh meleset).** Ekstraksi + grounding + resolusi
pemilik + gate 1 berjalan end-to-end. Kalau ini meleset, potong fitur lain, bukan
menggeser tanggal.

**24–30 Des — penagihan.** Email bertoken, cron, aturan frekuensi dan jam kerja,
gate 2, audit, halaman anggota. Deploy ulang.

**31 Des–3 Jan — pematangan.** Test tambahan, penanganan galat, README, proposal,
poster.

**4–6 Jan — pengumpulan.** Rekam video satu take, unggah, isi dashboard peserta.
Jangan menyisakan rekaman di hari terakhir.

## Milestone yang bisa diperiksa

| Tanggal | Bukti |
| --- | --- |
| 16 Des | `npm run build` sukses di Vercel, URL publik hidup |
| 23 Des | Transkrip contoh → 3 usulan → disetujui → muncul di `/tasks` |
| 30 Des | Penjadwal membuat usulan, disetujui, tugas berubah status, audit bertambah |
| 3 Jan | Proposal dan poster selesai, video tinggal direkam |
| 6 Jan | Enam berkas/tautan terunggah sebelum 23.59 |

## Ritme

- Satu repo, satu database bersama sejak hari pertama. Tidak ada penggabungan
  belakangan.
- Deploy mingguan, bukan di akhir.
- Setiap akhir sesi: perbarui `docs/00` dan commit dengan pesan `docs: update
  handover`.
- Review silang: Bryant membaca kode agen, Habibi membaca kode frontend. Tujuannya
  supaya tidak ada bagian yang hanya dipahami satu orang.
