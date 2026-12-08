# 08 UI-UX

## Prinsip

1. **Satu keputusan per layar.** Gate 1 hanya tentang menyetujui usulan; gate 2
   hanya tentang menyetujui pesan keluar.
2. **Bukti di samping keputusan.** Kutipan transkrip selalu tampil di samping
   tombol setuju, bukan di halaman lain.
3. **Agen tidak boleh terlihat lebih pintar dari kenyataan.** Skor keyakinan
   ditampilkan apa adanya; usulan di bawah 0,6 diberi warna peringatan.
4. **Tenang, bukan meriah.** Ini alat kerja yang dibuka tiap hari, bukan landing
   page. Tidak ada animasi masuk, tidak ada ilustrasi dekoratif.

## Tata letak

- Lebar maksimum konten 1024 px (`max-w-5xl`), padding horizontal 24 px.
- Header tunggal: nama produk, tagline pendek, lima tautan navigasi.
- Halaman dibagi menjadi: judul halaman (serif), paragraf penjelas singkat, lalu
  kartu-kartu.
- Kartu: latar putih, garis 1 px, sudut 8 px, tanpa bayangan.
- Jarak antarkartu 24 px; padding dalam kartu 20 px.

## Token desain

| Token | Nilai | Dipakai untuk |
| --- | --- | --- |
| `paper` | `#faf8f4` | Latar halaman |
| `surface` | `#ffffff` | Kartu |
| `ink` | `#17140f` | Teks utama |
| `muted` | `#6d655b` | Teks sekunder |
| `line` | `#e6e0d6` | Garis dan pembatas |
| `accent` | `#0f6b5c` | Aksi utama, status aktif |
| `accent-soft` | `#e5f2ee` | Latar chip aktif |
| `warn` | `#a33f14` | Lewat tenggat, keyakinan rendah |
| `warn-soft` | `#fbece5` | Latar peringatan |

Tipografi: judul halaman memakai serif (`Iowan Old Style`/Georgia), isi memakai
sans sistem. Skala: judul 30 px, judul kartu 14 px semi-bold, isi 14 px, meta 12
px, label 11 px huruf besar dengan jarak lebar.

## Komponen

- **Kartu** — pembungkus tunggal dengan judul bagian, petunjuk singkat, dan slot
  aksi di kanan.
- **Chip** — status dan penanda; empat nada: netral, aksen, peringatan, selesai.
- **Stat** — angka ringkas untuk dasbor.
- **Tombol utama** — latar aksen, teks putih, sudut 6 px. Satu per layar.
- **Tombol sekunder** — garis, latar kertas. Untuk tolak, buang, jalankan manual.
- **Blok kutipan** — garis kiri 2 px, teks 12 px miring tidak dipakai; teks
  normal agar tetap terbaca.

## Keadaan yang wajib dirancang

| Keadaan | Tampilan |
| --- | --- |
| Kosong | Satu kalimat penjelas, bukan ilustrasi |
| Memuat | Tombol nonaktif + teks "Jalankan Louis" berubah "Memproses…" |
| Berhasil | Banner hijau tipis di atas konten |
| Gagal validasi | Banner merah tipis, form tetap terisi |
| Agen gagal | Usulan tetap muncul dari fallback + chip keyakinan rendah |
| Token salah | Halaman mandiri tanpa data tugas |

Umpan balik keputusan di gerbang 2 menyebut hasil yang sebenarnya, bukan pesan
sukses umum:

| Hasil | Tampilan |
| --- | --- |
| Email terkirim | Banner hijau: keputusan tersimpan dan email terkirim |
| Email belum dikonfigurasi | Banner netral: tersimpan, tetapi hanya tercatat di audit |
| Pengiriman gagal | Banner peringatan: sebutkan alasannya, jangan klaim terkirim |
| Usulan sudah diproses | Banner netral: tidak ada yang dikirim ulang |
| Ditolak | Banner hijau: tidak ada email yang dikirim |

## Nada penulisan

- Kalimat pendek, bahasa Indonesia, tanpa istilah pemasaran.
- Agen selalu menyebut dirinya sebagai pengusul: "Louis mengusulkan…", bukan
  "Louis mengirim…".
- Hindari "AI-powered", "revolusioner", "seamless".
- Angka ditulis apa adanya: "lewat tenggat 3 hari", bukan "terlambat".

## Aksesibilitas

- Setiap input punya label terlihat atau `aria-label` (pemilik, tenggat).
- Fokus keyboard memakai outline 2 px berwarna aksen.
- Kontras teks utama terhadap latar 15:1; teks sekunder 5:1.
- Checkbox pada gate 1 diberi `aria-label` berisi judul tugas.
- Tombol memakai `<button>`; tautan memakai `<a>`.
- Status tidak hanya dibedakan warna; selalu ada teks.
- Halaman anggota dirancang untuk layar 360 px: satu kolom, target sentuh ≥ 40 px.

## Yang sengaja tidak ada

Dark mode, animasi transisi, grafik, ilustrasi, avatar, dan emoji. Semuanya
menambah permukaan tanpa menambah pemahaman.
