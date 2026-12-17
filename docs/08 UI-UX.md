# 08 UI-UX

## Prinsip

1. **Satu keputusan per layar.** Gerbang 1 hanya tentang menyetujui usulan; gerbang
   2 hanya tentang menyetujui pesan keluar.
2. **Bukti di samping keputusan.** Kutipan transkrip selalu tampil di samping
   tombol setuju, bukan di halaman lain.
3. **Agen tidak boleh terlihat lebih pintar dari kenyataan.** Skor keyakinan
   ditampilkan apa adanya; usulan di bawah 0,6 diberi warna peringatan.
4. **Tenang, bukan meriah.** Ini alat kerja yang dibuka tiap hari. Satu elemen
   berani (header dan alur), sisanya disiplin.

## Identitas

Louis terasa seperti berkas tindak lanjut, bukan dashboard SaaS. Caranya: kolom
bergaris, angka tabular, mono untuk bukti dan tanggal, dan satu bidang hijau
gelap di kepala halaman. Tidak ada serif, tidak ada krem, tidak ada kartu
membulat per baris.

## Tata letak

- Lebar maksimum konten 1024 px (`max-w-5xl`), padding horizontal 24 px.
- Header: wordmark "Louis" + tagline pendek, tautan navigasi, tombol utama
  "Rapat baru" (hanya PM), dan status akun (Masuk/Keluar). Di bawah 640 px,
  navigasi pindah ke bar bawah dengan lima ikon (Dasbor, Tugas, Setujui, Tim,
  Audit); anggota yang login melihat "Saya" menggantikan "Setujui". Halaman
  anggota `/t/*` tidak menampilkan bar itu karena bukan area pengelola.
- Saat login aktif, pengunjung non-PM tetap bisa membaca semua halaman; form
  tulis diganti pesan "Masuk sebagai PM" dan `/login` menampilkan akun uji juri.
- PWA ringan: `src/app/manifest.ts`, ikon 192/512 di `public/`, dan `themeColor`
  hijau gelap. Tanpa service worker/offline; tujuannya agar bisa dipasang ke
  layar utama ponsel saat demo.
- Halaman dibagi menjadi: judul berisi kabar, satu baris alur, lalu bagian yang
  dipisah garis rambut.
- Bagian tidak dibungkus kartu. Pemisah antarbagian adalah garis 1 px.
- Jarak vertikal: 40 px antarbagian, 14 px antar baris.

## Token desain

| Token | Nilai | Dipakai untuk |
| --- | --- | --- |
| `paper` | `#f2f3f0` | Latar halaman |
| `surface` | `#ffffff` | Bidang memo, input, tombol sekunder |
| `ink` | `#131917` | Teks utama |
| `muted` | `#5b6460` | Teks sekunder |
| `line` | `#d8dcd7` | Garis dan pembatas |
| `brand` | `#0e3b2e` | Header, tombol utama, tautan aksen |
| `brandink` | `#e9f1ec` | Teks di atas bidang brand |
| `lime` | `#cdf564` | Hanya untuk tombol utama di header |
| `flag` | `#b93d12` | Antrean "menunggu kamu", aktor agen |
| `flagsoft` | `#f8e9e2` | Latar slip peringatan |
| `danger` | `#8f2a20` | Terlambat, galat, keyakinan rendah |
| `today` | `#6b4400` | Tenggat hari ini |

Aturan warna: `lime` hanya boleh muncul di atas `brand`, tidak pernah sebagai
teks di atas kertas. Tiga warna status tidak boleh dipakai untuk hal lain.

## Tipografi

- IBM Plex Sans (400, 500, 600) untuk antarmuka.
- IBM Plex Mono (400, 500) untuk kutipan transkrip, tanggal, angka, dan nama
  tool.
- Skala: judul halaman 34/40 (ponsel 26/32), judul bagian 15/600, isi 15/24,
  sekunder 13/20, data mono 13, mikro 12. Tidak ada teks di bawah 11 px.
- Angka memakai `font-variant-numeric: tabular-nums` (kelas `tnum`).
- Rata kiri. Lebar baris isi maksimal 72 karakter.

## Komponen

- **Header** — bidang `brand`, tinggi 64 px (56 px di ponsel). Tautan aktif
  ditandai garis lime 2 px di bawah teks. Tombol utama: latar lime, teks brand,
  sudut 8 px.
- **Baris alur** — empat angka (usulan, ditagih, menunggu kamu, selesai) dengan
  label 13 px. Angka 24 px mono. Tahap yang butuh tindakan berwarna `flag` dan
  bisa diklik menuju halaman terkait. Ini elemen khas produk; jangan diganti
  kartu KPI.
- **Baris daftar** — inisial 24 px, judul 15 px medium, meta 13 px, kolom kanan
  berisi label tenggat relatif dan tanggal mono. Dipisah garis rambut, tanpa
  kartu dan tanpa bayangan.
- **Inisial** — lingkaran 24 px, satu warna (`#dfe3dd` dengan teks `#2f3a34`),
  maksimal dua huruf. Tidak ada foto. Nama lengkap selalu ada sebagai teks di
  baris yang sama.
- **Memo** — kotak garis 1 px, sudut 4 px, lebar maksimal 720 px. Kepala memo
  berisi "Kepada" dan "Subjek", isi memakai mono, tinggi mengikuti panjang pesan.
- **Tombol utama** — latar `brand`, teks putih, tinggi 36 px, sudut 6 px.
- **Tombol sekunder** — permukaan putih, garis 1 px, teks ink.
- **Kutipan** — garis kiri 2 px `line`, mono 13/22, tanpa tanda kutip dekoratif.

## Keadaan yang wajib dirancang

| Keadaan | Tampilan |
| --- | --- |
| Kosong | Satu kalimat penjelas, bukan ilustrasi |
| Memuat | Tombol nonaktif, teks berubah ("Memproses..."), `aria-busy` |
| Berhasil | Garis kiri `brand` 2 px di atas permukaan, satu kalimat |
| Gagal validasi | Kotak `flagsoft` dengan garis `danger`, form tetap terisi |
| Agen gagal | Usulan tetap muncul dari fallback, keyakinan ditandai |
| Token salah | Halaman mandiri tanpa data tugas |

Umpan balik keputusan di gerbang 2 menyebut hasil yang sebenarnya, bukan pesan
sukses umum:

| Hasil | Tampilan |
| --- | --- |
| Email terkirim | Garis kiri brand: keputusan tersimpan dan email terkirim |
| Email belum dikonfigurasi | Garis kiri abu: tersimpan, tetapi hanya tercatat di audit |
| Pengiriman gagal | Kotak `flagsoft` bergaris `danger`: status tidak berubah, usulan tetap menunggu |
| Isian dikosongkan | Kotak `flagsoft` bergaris `danger`: sebutkan kolomnya, tidak ada yang dikirim |
| Perpanjangan disetujui | Garis kiri brand: tenggat diperbarui |
| Usulan sudah diproses | Garis kiri abu: tidak ada yang dikirim ulang |
| Ditolak | Garis kiri brand: tidak ada email yang dikirim |

## Nada penulisan

- Kalimat pendek, bahasa Indonesia, tanpa istilah pemasaran.
- Agen menyebut dirinya pengusul: "Louis mengusulkan", bukan "Louis mengirim".
- Hindari "AI-powered", "revolusioner", "seamless", dan tanda pisah panjang di
  teks antarmuka.
- Angka ditulis apa adanya: "Telat 6 hari", bukan "terlambat".

## Aksesibilitas

- Setiap input punya label terlihat atau `aria-label` (pemilik, tenggat, judul).
- Fokus keyboard memakai outline 2 px `brand` dengan offset 2 px.
- Kontras minimum 4,5:1 untuk teks. `flag`, `danger`, dan `today` di atas kertas
  sudah diukur lolos.
- Checkbox pada gerbang 1 diberi `aria-label` berisi judul tugas.
- Status tidak hanya dibedakan warna; selalu ada teks.
- Tombol memakai `<button>`, tautan memakai `<a>`.
- Halaman anggota dirancang untuk 360 px: satu kolom, target sentuh 44 px.
- `prefers-reduced-motion` mematikan transisi.

## Yang sengaja tidak ada

Dark mode, animasi masuk, ilustrasi dekoratif, emoji, grafik palsu, dan foto
profil. Inisial singkat diizinkan karena membantu memindai pemilik tugas; foto
tidak, karena menambah beban tanpa menambah informasi.

## Larangan yang dijaga saat meninjau

Krem hangat dengan judul serif, empat kotak KPI, kartu membulat untuk setiap
baris, bayangan berlapis, gradien, pil status berwarna-warni, label huruf besar
di atas judul, dan meta yang dirangkai titik tengah. Semuanya pernah muncul di
versi awal dan sengaja dihapus.
