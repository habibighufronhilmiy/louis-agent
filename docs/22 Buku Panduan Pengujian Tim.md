# 22 Buku Panduan Pengujian Tim

Panduan praktis untuk tim yang menguji Louis secara manual di produksi atau lokal.
Tujuannya supaya setiap orang menguji dengan langkah yang sama, mencatat bukti,
dan melaporkan temuan dengan format seragam.

- **Produksi:** https://louis-agent.vercel.app
- **Akun PM uji juri:** tertera di halaman `/login` (diatur lewat env
  `DEMO_PM_EMAIL` / `DEMO_PM_PASSWORD`).
- **Repo & dokumen:** `docs/04` (alur pengguna), `docs/05` (AI), `docs/07` (API),
  `docs/15` (Q&A), `docs/qa/qa-matrix.md`.

## 1. Aturan main sebelum menguji

1. **Pakai workspace uji sendiri.** Jangan menghapus atau mengubah workspace demo
   `Studio Demo` (`w_demo`) karena dipakai juri.
2. **Gunakan data sintetis.** Jangan mengetik nama klien, transkrip, atau data
   pribadi nyata ke aplikasi. Nama dan email fiktif (`@studio.test`) aman.
3. **Satu email = satu workspace.** Untuk menguji anggota, siapkan akun Google
   atau email kedua yang belum terdaftar. Jangan mendaftarkan email yang sudah
   dipakai akun PM lain.
4. **Jangan mengetes di data produksi lewat lokal.** Untuk pengujian lokal, jalankan
   dengan penyimpanan berkas (`LOUIS_STORE=file`, `LOUIS_DB_FILE=...`) atau kosongkan
   `NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_ANON_KEY` (mode demo terbuka).
   Jangan menempelkan kunci produksi ke aplikasi lokal tanpa `LOUIS_STORE=file`.
5. **Jangan menyebarkan kredensial** (password akun demo, `BREVO_API_KEY`, SMTP key,
   `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `TOKEN_SECRET`).
6. **Catat bukti:** screenshot/video layar singkat + jam kejadian + browser/versi.
7. **Bedakan bug vs batasan.** Lihat bagian 8 sebelum melapor.

## 2. Jalur cepat 10 menit (semua orang wajib coba)

| No | Langkah | Hasil yang diharapkan | Status |
| --- | --- | --- | --- |
| Q1 | Buka https://louis-agent.vercel.app/login, masuk dengan akun PM uji | Diarahkan ke dasbor PM berisi data demo (tugas, rapat, angka ringkas) | ⬜ |
| Q2 | Buat akun baru lewat `/register` (email + password) atau Google | Langsung diarahkan ke `/onboarding` tanpa klik email konfirmasi | ⬜ |
| Q3 | Isi nama & nama workspace, klik **Buat workspace & mulai sebagai PM** | Masuk dasbor workspace baru; `/tasks` kosong; `/people` hanya berisi diri sendiri (tidak ada Dinda/Rani) | ⬜ |
| Q4 | Buka `/meetings/new`, buat rapat dengan transkrip ≥ 40 karakter, klik **Simpan dan ekstrak** | Halaman rapat menampilkan **Jejak agen** dan **Gerbang 1** berisi usulan tugas | ⬜ |
| Q5 | Di Gerbang 1, setujui semua usulan yang yakin > 60% | Tugas muncul di `/tasks`; status menjadi `Berjalan`/`Belum ditugaskan` | ⬜ |
| Q6 | Buka **Catat rapat langsung** di halaman rapat, pilih **Mikrofon**, klik **Mulai mencatat**, ucapkan “Rani tolong kirim laporan penjualan sebelum Jumat.”, lalu **Stop & selesaikan** | Peringatan speaker terlihat; transkrip muncul otomatis; setelah **Simpan, rangkum & jalankan Louis** muncul **Ringkasan rapat** dan Gerbang 1 | ⬜ |

Jika Q1–Q6 lulus, lanjutkan skenario lengkap sesuai peran.

## 3. Akun, peran, dan akses

| Peran | Cara mendapatkannya | Halaman yang boleh dibuka |
| --- | --- | --- |
| **PM** | Akun PM uji di `/login`, atau pengguna baru yang membuat workspace di `/onboarding` | Semua halaman pengelola: `/`, `/tasks`, `/approvals`, `/people`, `/audit`, `/settings`, `/meetings/*` |
| **Anggota** | Email didaftarkan PM di `/people` workspace tujuan, lalu masuk dengan Google/email tersebut | `/tasks/mine`, `/meetings/[id]/catat`, `/t/[token]` (tautan tugas); halaman pengelola dialihkan ke `/tasks/mine` |
| **Tamu / tanpa login** | Tidak login | `/login`, `/register`, `/forgot-password`, `/reset-password`, `/invite/[token]`, `/t/[token]` |

Catatan: halaman `/meetings/[id]` (detail + Gerbang 1) hanya untuk PM. Anggota
membuka catatan lewat `/meetings/[id]/catat` dari daftar **Rapat workspace** di
`/tasks/mine`. Semua data terisolasi per workspace.

## 4. Skenario pengujian lengkap

Tandai ✅ lulus / ❌ gagal / ⚠️ perlu dicek, lalu isi catatan.

### A. Auth & onboarding

| ID | Langkah | Hasil diharapkan | Status |
| --- | --- | --- | --- |
| A1 | `/register` dengan email baru + password (min. 6 karakter) | Langsung masuk dan diarahkan ke `/onboarding`; tidak diminta cek email | ⬜ |
| A2 | Login Google dengan akun Google nyata | Masuk; jika belum punya workspace → `/onboarding`; jika sudah → dasbor/`/tasks/mine` | ⬜ |
| A3 | Login dengan password salah | Pesan galat jelas; tetap di `/login` | ⬜ |
| A4 | `/forgot-password` dengan email terdaftar | Muncul pesan generik “Jika email terdaftar…”; email reset masuk (cek inbox + spam); klik tautan → `/reset-password` → isi sandi baru → login dengan sandi baru | ⬜ |
| A5 | Buka `/reset-password` tanpa sesi | Ditolak dengan pesan jelas + tautan minta tautan baru | ⬜ |
| A6 | Dua akun di dua workspace berbeda | Akun A tidak melihat tim/rapat/tugas/persetujuan akun B; `/meetings/<id-rapat-B>` → 404 | ⬜ |

### B. Tim, undangan, pengaturan

| ID | Langkah | Hasil diharapkan | Status |
| --- | --- | --- | --- |
| B1 | PM membuka `/people`, menambah anggota dengan email akun kedua (nama, peran, atasan) | Anggota masuk daftar; badge undangan tampil: `undangan terkirim` / `gagal` / `belum dikirim` | ⬜ |
| B2 | Anggota membuka tautan `/invite/<token>` dari email undangan | Halaman menampilkan nama workspace + email yang diundang; tombol masuk/daftar memakai email tersebut; setelah login diarahkan ke `/tasks/mine` | ⬜ |
| B3 | Buka tautan undangan saat login dengan akun email berbeda | Muncul peringatan email tidak cocok dan tombol keluar untuk ganti akun | ⬜ |
| B4 | Anggota login, lalu buka `/people`, `/settings`, `/meetings/m_03` | Dialihkan ke `/tasks/mine` (tidak bisa mengakses halaman PM) | ⬜ |
| B5 | PM mengubah nama/peran/atasan anggota di `/people` | Perubahan tersimpan dan tampil di daftar | ⬜ |
| B6 | PM menonaktifkan anggota, lalu anggota mencoba login | Login ditolak dengan pesan akun nonaktif; PM dapat mengaktifkan kembali | ⬜ |
| B7 | PM membuka `/settings`, mengganti nama workspace | Nama tersimpan dan tampil di header/halaman | ⬜ |
| B8 | PM menghapus workspace uji: ketik `HAPUS` → hapus | Kembali ke `/onboarding`; data workspace hilang; workspace demo tidak bisa dihapus | ⬜ |

### C. Rapat online

| ID | Langkah | Hasil diharapkan | Status |
| --- | --- | --- | --- |
| C1 | PM membuka `/meetings/online`, isi judul, tanggal, jam WIB, durasi, pilih peserta, simpan | Ruang Jitsi `https://meet.jit.si/louis-<kode>` dibuat; redirect ke halaman rapat; undangan Brevo terkirim ke peserta (atau alasan `skipped`/`failed` bila email `.test`) | ⬜ |
| C2 | Di halaman rapat online, klik **Unduh kalender (.ics)** | Berkas `.ics` terunduh, berisi jadwal WIB yang benar saat diimpor ke kalender | ⬜ |
| C3 | Klik **Buka ruang online** | Ruang Jitsi terbuka di tab baru | ⬜ |
| C4 | Halaman rapat online saat belum ada transkrip | Tersedia **Catat rapat langsung** dan form tempel transkrip manual | ⬜ |

### D. Catat rapat langsung + ringkasan (fitur baru)

> Syarat: Chrome/Edge desktop (audio tab), izin mikrofon diberikan. Di produksi
> `GEMINI_API_KEY` harus terisi. Tanpa itu, mode mikrofon memakai Web Speech API
> browser dan audio tab menampilkan pesan error.

| ID | Langkah | Hasil diharapkan | Status |
| --- | --- | --- | --- |
| D1 | Buka **Catat rapat langsung** dari halaman rapat (PM) atau **Rapat workspace** di `/tasks/mine` (anggota) | Halaman `/meetings/[id]/catat` terbuka; judul rapat tampil; anggota tidak dialihkan | ⬜ |
| D2 | Pilih **Mikrofon** | Muncul peringatan **“Pakai speaker, bukan headphone.”** | ⬜ |
| D3 | Pilih **Audio tab** | Muncul petunjuk **Bagikan audio tab** (Chrome/Edge desktop) | ⬜ |
| D4 | Mode mikrofon: klik **Mulai mencatat**, izinkan mikrofon, ucapkan kalimat komitmen bahasa Indonesia, tunggu beberapa detik | Status berubah jadi **“Mendengarkan lewat Gemini Transcribe Live.”**; timer berjalan; transkrip final muncul otomatis; teks bisa diedit | ⬜ |
| D5 | Saat merekam, klik **Stop & selesaikan** | Status menyelesaikan transkrip; tombol **Mulai mencatat** kembali; transkrip terakhir tetap ada | ⬜ |
| D6 | Kosongkan transkrip < 40 karakter | Tombol **Simpan, rangkum & jalankan Louis** nonaktif; penghitung karakter tampil | ⬜ |
| D7 | Isi transkrip ≥ 40 karakter, klik **Simpan, rangkum & jalankan Louis** (PM) | Dialihkan ke `/meetings/<id>?saved=notes`; muncul **Ringkasan rapat** dan **Gerbang 1**; di `/audit`? (tidak wajib) | ⬜ |
| D8 | Login sebagai anggota, buka `/tasks/mine`, klik **Catat rapat** / **Buka catatan** | Bisa membuka halaman, melihat ringkasan, menekan **Mulai mencatat** sampai status Gemini muncul; **tidak** dialihkan ke halaman lain | ⬜ |
| D9 | Anggota menyimpan transkrip | Tetap di halaman catat dengan banner “Transkrip dan ringkasan tersimpan”; PM melihat hasilnya di Gerbang 1 | ⬜ |
| D10 | Audio tab: buka Jitsi di tab lain, di halaman catat pilih **Audio tab**, klik **Mulai mencatat**, pilih tab Jitsi dan centang **Bagikan audio tab**, lalu ada peserta berbicara | Suara dari tab tertangkap ke transkrip (tanpa perlu speaker); video layar tidak direkam; menghentikan share menghentikan rekaman | ⬜ |
| D11 | Rapat sudah disetujui (`approved`), catat ulang lalu simpan | Transkrip dan ringkasan diperbarui; tugas yang sudah aktif **tidak berubah** | ⬜ |
| D12 | Uji di browser selain Chrome/Edge atau tanpa izin mikrofon | Muncul pesan galat jelas; tidak crash; pengguna bisa mengetik manual | ⬜ |
| D13 | Teks transkrip sebelumnya sudah ada, lalu rekam baru | Hasil baru ditambahkan di belakang teks lama; menghapus teks dulu memungkinkan mulai dari kosong | ⬜ |

Catatan pengujian D10: berbagi audio tab memerlukan Chrome/Edge desktop. Di
dialog berbagi Chrome, tab yang dipilih harus tab rapat (Jitsi/Meet), bukan
seluruh layar, dan opsi **Bagikan audio tab** dicentang. Jika opsi tidak muncul,
catat sebagai batasan browser/OS, bukan bug aplikasi.

### E. Alur inti: ekstraksi, Gerbang 1, penjadwal, Gerbang 2, anggota

| ID | Langkah | Hasil diharapkan | Status |
| --- | --- | --- | --- |
| E1 | Buat rapat baru dengan transkrip berisi 2–3 komitmen jelas (contoh: “Rani tolong kirim laporan penjualan sebelum Jumat. Budi siapkan slide demo besok.”) dan klik **Simpan dan ekstrak** | Jejak agen menampilkan 4 langkah (`transcript.extract_tasks`, `people.search`, `calendar.check`, `tasks.similar`); usulan muncul di Gerbang 1 dengan kutipan persis dari transkrip | ⬜ |
| E2 | Di Gerbang 1, ubah judul/pemilik/tenggat salah satu usulan; hilangkan centang usulan lain; setujui | Hanya usulan yang dicentang menjadi tugas aktif; yang dibuang tidak muncul di `/tasks`; suntingan tersimpan | ⬜ |
| E3 | Usulan keyakinan rendah (< 60%) | Baris diberi peringatan; menyimpan tanpa mencentang “sudah saya periksa” ditolak untuk seluruh form (tidak ada tugas tersimpan setengah) | ⬜ |
| E4 | Buka `/tasks`, filter status, lalu `/tasks/export` | Filter bekerja; CSV terunduh; sel yang diawali `=`, `+`, `-`, `@` diamankan dari formula injection | ⬜ |
| E5 | Buka `/tasks/[id]`, ubah judul/pemilik/tenggat, atau batalkan tugas | Perubahan tersimpan dan tercatat di `/audit` | ⬜ |
| E6 | Buka `/approvals`, klik **Jalankan penjadwal** (centang *abaikan jam kerja* bila di luar 09.00–17.00 WIB) | Muncul usulan pengingat/eskalasi/perpanjangan yang sesuai aturan; memanggil dua kali tidak menggandakan usulan pending | ⬜ |
| E7 | Di Gerbang 2, edit subjek/isi lalu **Setujui & kirim** ke penerima email asli (bukan `.test`) | Bila Brevo aktif: email masuk, banner `sent`; bila gagal: banner gagal dan status tugas **tidak** berubah; tanpa Brevo: tercatat di audit | ⬜ |
| E8 | Tolak salah satu usulan di Gerbang 2 | Usulan hilang dari daftar pending; tercatat di audit | ⬜ |
| E9 | Buka tautan `/t/<token>` milik anggota tanpa login; klik **Selesai** dengan bukti kosong/1–2 huruf, lalu isi bukti ≥ 3 huruf | Bukti pendek ditolak; bukti valid menutup tugas (`Selesai`) dan tercatat di audit | ⬜ |
| E10 | Di `/t/<token>`, pilih **Terhambat**; jalankan penjadwal lagi | Status jadi terhambat; usulan berikutnya eskalasi ke atasan (bukan pengingat ke pemilik) | ⬜ |
| E11 | Di `/t/<token>`, ajukan perpanjangan 1–7 hari | Muncul usulan `extension` di `/approvals`; tenggat baru berubah hanya setelah PM menyetujui | ⬜ |
| E12 | Buka `/audit`, coba filter | Kejadian terbaru lengkap dan filter bekerja | ⬜ |

### F. Operasional & tampilan

| ID | Langkah | Hasil diharapkan | Status |
| --- | --- | --- | --- |
| F1 | Kirim pengingat ke email asli lalu cek inbox/spam | Email berisi tautan `/t/...` dan tanda tangan **Louis**; tautan bisa dibuka | ⬜ |
| F2 | Cek email ringkasan mingguan (dikirim Senin sekitar 16.00 WIB ke `DIGEST_EMAIL`) | Email ringkasan berisi daftar tindak lanjut; jika hari bukan Senin, catat “belum dijadwalkan” | ⬜ |
| F3 | Buka di layar ponsel (390×844) | Navigasi bawah tampil untuk anggota/PM; tombol dan input tetap bisa dipakai; tidak ada scroll horizontal | ⬜ |
| F4 | Navigasi keyboard: Tab dari awal halaman, Enter untuk tombol | Skip link “Lewati ke konten utama” berfungsi; fokus terlihat; tidak ada elemen terjebak | ⬜ |
| F5 | Header, tab browser, manifest PWA | Hanya menampilkan **Louis** (tanpa tagline “tindak lanjut rapat”) | ⬜ |

## 5. Format laporan temuan

Kirim ke Habibi (atau tulis di grup tim) dengan format berikut. Satu temuan satu
baris/entri, jangan digabung.

```
ID Temuan : T-<nomor>
Area      : Auth / Tim / Rapat / Catat Langsung / Gerbang 1 / Gerbang 2 / Anggota / UI
Browser   : Chrome 1xx / Edge 1xx / Safari / Android Chrome / ...
Perangkat : Laptop Windows / Mac / HP ...
Akun      : PM / Anggota / Tamu (jangan tulis password)
Langkah   : 1) ... 2) ... 3) ...
Diharap   : ...
Aktual    : ...
Bukti     : tautan screenshot/video + jam (WIB)
Tingkat   : Blocker / Mayor / Minor / Kosmetik
```

Tingkat keparahan:

- **Blocker:** fitur inti tidak bisa diakses sama sekali (login gagal total, halaman error 500, data workspace lain terlihat).
- **Mayor:** fitur utama gagal atau salah hasil (Gerbang 2 gagal kirim, transkrip tidak masuk, ringkasan tidak muncul padahal model aktif, anggota bisa masuk halaman PM).
- **Minor:** fitur pendukung terganggu, ada workaround.
- **Kosmetik:** teks/typo/tata letak.

## 6. Troubleshooting cepat

| Gejala | Kemungkinan penyebab | Tindakan |
| --- | --- | --- |
| Daftar email/password tidak langsung masuk | Pengaturan Confirm email di Supabase masih ON | Laporkan ke Habibi; sementara pakai Google atau akun demo |
| Email reset/undangan tidak masuk | Masuk spam, email `.test` tidak dikirim, atau SMTP belum benar | Cek spam; untuk `.test` pakai email asli; laporkan bila email asli tetap tidak menerima |
| “Email ini sudah terdaftar” saat menambah anggota | Satu email hanya untuk satu workspace | Pakai akun email lain untuk anggota uji |
| Mikrofon tidak menghasilkan transkrip | Izin mikrofon ditolak / bukan HTTPS / browser tidak didukung | Izinkan mikrofon, pakai Chrome/Edge, pastikan URL `https://` |
| Audio tab tidak bisa dipilih | Browser/OS tidak mendukung atau bukan desktop | Pakai Chrome/Edge desktop; pilih Mikrofon + speaker sebagai gantinya |
| Transkripsi berhenti tiba-tiba | Koneksi putus atau kuota Gemini habis | Transkrip sejauh ini aman; klik Simpan; coba lagi beberapa saat |
| Ringkasan berbunyi “Ringkasan otomatis (tanpa model)” | `GEMINI_API_KEY` kosong atau model sedang gagal | Bukan crash; laporkan bila terjadi terus-menerus di produksi |
| Halaman rapat kembali ke `/tasks/mine` | Sedang login sebagai anggota (halaman detail khusus PM) | Gunakan halaman `/meetings/[id]/catat` atau minta PM membuka detail |
| Data tidak muncul setelah refresh | Cache atau belum revalidate | Muat ulang; jika tetap, catat workspace & waktu kejadian |

## 7. Menjalankan pengujian lokal (opsional untuk tim teknis)

```bash
npm ci
cp .env.example .env.local
# isi GEMINI_API_KEY bila ingin menguji transkripsi/ringkasan dengan model
npm run dev
```

Agar tidak menyentuh Supabase produksi:

- Untuk data: set `LOUIS_STORE=file` (dan opsional `LOUIS_DB_FILE=.data/db-uji.json`).
- Untuk mematikan login sepenuhnya (mode demo terbuka): kosongkan
  `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- Untuk menguji auth lokal dengan aman: gunakan proyek Supabase terpisah, jangan
  proyek produksi.

Pemeriksaan otomatis:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## 8. Batasan yang diketahui (bukan bug)

- **Satu email satu workspace:** belum ada multi-workspace membership, admin
  perusahaan, atau SSO.
- **Audio tab hanya Chrome/Edge desktop.** Fallback Web Speech API hanya untuk
  mikrofon. Di mode live belum ada pemisahan pembicara otomatis.
- **Sesi transkripsi Gemini 10 menit:** aplikasi menyambung ulang otomatis tiap 9
  menit; pemutusan jaringan bisa memicu “menyambung ulang (n/3)”.
- **Kuota gratis Gemini dipakai bersama.** Jika kuota habis, transkripsi mikrofon
  jatuh ke Web Speech API dan ringkasan memakai fallback deterministik.
- **Ruang Jitsi publik:** siapa pun yang punya tautan bisa bergabung.
- **Token `/t/*`** belum punya kedaluwarsa/pencabutan manual.
- **Penyimpanan Supabase** masih menulis seluruh snapshot (belum atomik per
  entitas); berkas JSON lokal hanya aman untuk satu proses.
- Belum ada rate limit ekstraksi/transkripsi, retensi transkrip 90 hari, atau
  penyamaran PII.
- Tanpa `BREVO_API_KEY`, email tidak benar-benar terkirim; keputusan tetap
  tercatat di audit.
- Kalender hanya memeriksa akhir pekan, belum hari libur nasional.

## 9. Daftar periksa akhir

- [ ] Q1–Q6 jalur cepat lulus
- [ ] A1–A6 auth & onboarding lulus (catat bagian yang tidak bisa diuji tanpa akses email/Google)
- [ ] B1–B8 tim, undangan, pengaturan lulus
- [ ] C1–C4 rapat online lulus (bila memakai penerima email asli)
- [ ] D1–D13 catat rapat langsung + ringkasan lulus (mikrofon dan audio tab)
- [ ] E1–E12 alur inti lulus
- [ ] F1–F5 operasional & tampilan lulus
- [ ] Semua temuan sudah ditulis dengan format bagian 5 dan dikirim ke Habibi
- [ ] Workspace uji sudah dihapus atau dibiarkan hanya berisi data sintetis
