# Data uji ekstraksi

Transkrip sintetis untuk mengukur presisi dan recall ekstraksi. Labelnya ada di
`labels.json`; rencana metrik ada di `docs/16 Evaluasi Model.md`.

## Isi

| Berkas | Kasus |
| --- | --- |
| `01-komitmen-jelas.txt` | Komitmen dengan nama dan tenggat eksplisit |
| `02-tanpa-pemilik.txt` | Komitmen tanpa pemilik |
| `03-tenggat-relatif.txt` | Tenggat relatif (besok, minggu depan) |
| `04-tanpa-komitmen.txt` | Diskusi saja, harus menghasilkan nol tugas |
| `05-komitmen-ganda.txt` | Satu komitmen diulang dua kali |
| `06-nama-ambigu.txt` | Nama depan sama, satu tidak ada di direktori |
| `07-tenggat-lampau.txt` | Tenggat yang sudah lewat |
| `08-campur-bahasa.txt` | Indonesia–Inggris |
| `09-pertanyaan-mirip-komitmen.txt` | Pertanyaan yang mirip komitmen |
| `10-berulang.txt` | Tugas berulang dari rapat sebelumnya |
| `11-penolakan-komitmen.txt` | Usulan yang ditolak/ditunda, tidak boleh menjadi tugas |
| `12-alih-pemilik.txt` | Pemilik berubah di tengah percakapan (ambil alih) |
| `13-tenggat-akhir-pekan.txt` | Tenggat jatuh di akhir pekan dan tanggal eksplisit |
| `14-tugas-bersyarat.txt` | Campuran laporan pekerjaan selesai dan tugas baru |
| `15-transkrip-padat.txt` | Transkrip lebih panjang dengan komitmen di awal, tengah, akhir |

## Cara memakai

1. Isi `GEMINI_API_KEY`, jalankan aplikasi.
2. Untuk tiap berkas: buat rapat, tempel isi, ekstrak, catat usulan sebelum
   disetujui.
3. Bandingkan dengan `labels.json`. Hitung presisi, recall, akurasi pemilik, dan
   akurasi tanggal.
4. Tulis hasil di `docs/16`. Jangan mengarang angka.

Cara otomatis: `npm run eval` (butuh `GEMINI_API_KEY`). Hasil mentah disimpan di
`data/eval/results/`.

## Aturan

- Semua data sintetis. Jangan menambahkan transkrip rapat nyata tanpa izin.
- Kalau menambah berkas, tambahkan juga labelnya di `labels.json`.
- Jangan mengubah isi berkas untuk "membantu" model setelah melihat hasil; itu
  membuat evaluasi tidak sah.
