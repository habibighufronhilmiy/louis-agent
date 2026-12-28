# Proposal Lomba - Louis: Agen Tindak Lanjut Rapat

> Draf rakitan dari `docs/proposal/` per 28 Desember 2026. Format akhir (Times
> New Roman 12, spasi 1,5, margin, PDF) mengikuti checklist di `docs/20`.

## A. Sampul

Isi memakai template resmi: judul "Louis - Agen Tindak Lanjut Rapat", nama tim,
anggota, asal kampus, dan tahun.

## B. Latar Belakang Masalah

### B.1 Situasi dan akar masalah

Setiap pekan, rapat koordinasi menghasilkan puluhan komitmen kerja yang sudah
disepakati bersama, lengkap dengan penanggung jawab dan tenggatnya. Komitmen
tersebut umumnya berhenti sebagai baris teks di dokumen notulen atau pesan
singkat, tanpa mekanisme penagihan yang konsisten setelah rapat ditutup.
Akibatnya, sebagian tugas tidak pernah dikerjakan, sebagian lainnya terlambat
tanpa diketahui lebih awal, dan rapat pekan berikutnya habis untuk mengulang
pembahasan yang sama. Aplikasi manajemen tugas konvensional belum menyelesaikan
celah ini karena perannya berhenti pada penyimpanan daftar pekerjaan; pekerjaan
mengingat, memeriksa progres, menagih pemilik tugas, dan menaikkan hambatan ke
atasan tetap sepenuhnya ditanggung secara manual oleh manusia.

### B.2 Pihak yang terdampak

Permasalahan ini paling terasa pada **project manager (PM) di agensi digital
berukuran 15–40 orang** yang rata-rata memimpin **8–15 rapat klien per minggu**.
Pada beban rapat seperti ini, satu PM harus melacak puluhan komitmen paralel
lintas klien dan lintas anggota tim. Ketika tindak lanjut dilakukan manual lewat
pesan satu per satu, PM kehilangan waktu kerja produktif sekaligus menghadapi
risiko human error berupa tugas yang luput ditagih atau justru ditagih berulang
di luar jam kerja. Di sisi lain, mewajibkan seluruh anggota tim membuka aplikasi
manajemen proyek baru untuk memperbarui status sering menimbulkan hambatan
adopsi. Oleh karena itu, dibutuhkan kolaborasi manusia–AI di mana agen
menjalankan pemantauan rutin secara terukur, sementara manusia tetap memegang
kendali atas setiap keputusan yang menyentuh orang lain.

### B.3 Bukti lapangan dan rencana pengukuran awal

Sebagai validasi langsung terhadap masalah di atas, tim menyusun wawancara
singkat terstruktur kepada **2–3 project manager** dari agensi digital kecil
sebelum tahap finalisasi karya. Tiga indikator baseline yang digali meliputi:

1. Jumlah *action item* rapat yang terlewat atau melewati tenggat dalam satu
   bulan terakhir.
2. Mekanisme penagihan yang saat ini digunakan (pesan instan manual, email, atau
   pengecekan pada rapat berikutnya).
3. Estimasi waktu PM per minggu yang habis khusus untuk menagih status tindak
   lanjut.

Selama tahap pengembangan dan pengujian teknis untuk kompetisi, seluruh evaluasi
ekstraksi (15 transkrip sintetis di `data/eval/`) dan skenario demo
(`src/lib/seed.ts`) menggunakan data sintetis untuk menjaga privasi dan
memastikan tidak ada data pribadi atau transkrip klien nyata yang masuk ke
repositori.

### B.4 Batasan ruang lingkup

Ruang lingkup permasalahan yang diselesaikan oleh Louis dibatasi secara tegas
pada **alur tindak lanjut pascarapat**: menyaring komitmen dari transkrip teks
dengan bukti kutipan asli, memverifikasi tugas sebelum aktif (Gerbang 1),
menjadwalkan usulan pengingat dan eskalasi berdasarkan aturan deterministik yang
menunggu persetujuan manusia (Gerbang 2), serta menyediakan tautan bertoken agar
anggota dapat menutup tugas dengan bukti tanpa perlu membuat akun baru. Louis
sengaja tidak dirancang sebagai platform manajemen proyek menyeluruh—fitur
seperti papan kanban, ruang obrolan internal, transkripsi audio otomatis, dan
integrasi kalender libur nasional berada di luar cakupan versi kompetisi ini.

## C. Solusi yang Ditawarkan

### C.1 Bentuk produk

Louis adalah aplikasi web satu *codebase* (Next.js 16 App Router di Vercel)
dengan dua wajah: **dasbor pengelola** untuk project manager (PM) dan **halaman
anggota bertoken** (`/t/<token>`) yang cukup dibuka lewat browser tanpa memasang
aplikasi atau membuat akun. Di samping keduanya, agen berjalan di sisi server:
menyaring komitmen dari transkrip, memeriksa kutipan dan pemilik, lalu
mengusulkan pengingat atau eskalasi sesuai aturan kode.

### C.2 Fitur utama

1. **Ekstraksi dengan kutipan wajib.** Transkrip rapat diubah menjadi usulan
   tugas (judul, pemilik, tenggat, prioritas, kutipan, keyakinan). Kutipan harus
   potongan asli transkrip (minimal 20 karakter setelah normalisasi); usulan
   tanpa kutipan sah dibuang sebelum masuk database. Rantai model Gemini Flash
   Lite → Flash → aturan deterministik menjaga aplikasi tetap jalan tanpa kunci
   API.
2. **Gerbang 1 — review manusia.** Tidak ada tugas aktif sebelum PM menyetujui.
   PM dapat mengubah judul, pemilik, tenggat, atau membuang usulan; usulan
   berkeyakinan rendah (< 0,6) wajib dicentang per periksa dan tidak bisa
   disetujui massal.
3. **Penagihan terjadwal yang deterministik.** Penjadwal harian memilih tugas
   yang perlu ditagih berdasarkan aturan kode: jam kerja `Asia/Jakarta`,
   maksimal dua pengingat per tugas per tujuh hari, pengingat H-1 atau saat
   tenggat lewat, dan eskalasi setelah lewat dua hari dan sudah diingatkan.
4. **Gerbang 2 — persetujuan sebelum kirim.** Setiap pengingat, eskalasi, dan
   perpanjangan menjadi draft yang bisa diedit, disetujui, atau ditolak. Email
   baru dikirim setelah disetujui; bila pengiriman gagal, status tugas tidak
   maju dan kejadian `send_failed` tercatat agar bisa dicoba ulang.
5. **Halaman anggota dan bukti.** Pemilik tugas membuka tautan bertoken,
   menandai **selesai** (wajib bukti), **terhambat** (memicu usul eskalasi), atau
   **meminta perpanjangan 1–7 hari** yang menunggu persetujuan PM. Tautan atasan
   memakai peran baca-saja (`v`) yang ditolak server bila dipakai mengubah tugas.
6. **Identitas, tim, dan rapat online.** Login Google atau email/password
   (Supabase Auth) membedakan PM dan anggota; hanya PM yang boleh menulis data.
   PM dapat mengelola anggota/atasan, mengekspor tugas ke CSV, dan membuat rapat
   online dengan ruang Jitsi Meet acak + undangan email berisi tautan dan berkas
   kalender `.ics`.

### C.3 Keunggulan dibanding solusi eksisting

- **Alat tugas menyimpan; Louis menagih.** Notion, ClickUp, atau Trello berhenti
  pada daftar pekerjaan. Louis membaca transkrip, menyusun usulan dengan bukti,
  lalu menjalankan penagihan berulang dengan gerbang persetujuan.
- **Setiap usulan bisa dilacak ke kalimat asalnya.** Kutipan transkrip tampil di
  samping keputusan di Gerbang 1 dan Gerbang 2.
- **Aturan penagihan bisa diuji.** Frekuensi, jam kerja, ambang eskalasi,
  idempotensi usulan, dan grounding kutipan ditutup unit test — bukan sekadar
  janji di prompt.
- **Jejak agen terbuka.** Halaman rapat menampilkan empat langkah tool
  (`transcript.extract_tasks`, `people.search`, `calendar.check`,
  `tasks.similar`) beserta masukannya, dan `/audit` mencatat aktor, waktu, serta
  alasan setiap perubahan.

### C.4 Pembagian peran manusia, agen, dan kode

| Pekerjaan | Agen (model) | Kode deterministik | Manusia |
| --- | --- | --- | --- |
| Menyaring komitmen dari transkrip | Ya | Pemeriksaan kutipan & skema | Memutuskan pemilik di Gerbang 1 |
| Menghitung tenggat & pekerjaan | Tidak | Tanggal `Asia/Jakarta`, akhir pekan, tenggat lampau | Boleh mengubah di Gerbang 1 |
| Menentukan kapan menagih | Tidak | `policy.ts` + `chase.ts` | Menyetujui/menolak di Gerbang 2 |
| Mengirim email / undangan | Tidak | Template + Brevo + `decideApproval` | Menyetujui isi pesan |
| Menutup tugas | Tidak | Token HMAC peran `m`/`v`, wajib bukti | Pemilik tugas |

## D. Rancangan Teknis

### D.1 Arsitektur sistem dan penyimpanan

Louis dibangun sebagai aplikasi web monolitik modular berbasis **Next.js 16 (App
Router)** yang dijalankan di Vercel dengan **PostgreSQL (Supabase)** sebagai
penyimpanan produksi. Satu *codebase* melayani tiga aktor dalam dua antarmuka
berbeda: dasbor pengelola untuk *project manager* (PM), halaman tindak lanjut
ringan lewat tautan bertoken (`/t/[token]`) untuk anggota tim maupun atasan
tanpa kewajiban membuat akun, serta penjadwal agen di sisi server.

```mermaid
flowchart TB
  subgraph Klien
    PM["Dashboard PM"]
    MB["Halaman anggota (/t/token)"]
  end
  subgraph Server["Next.js 16 di Vercel"]
    PX["proxy.ts + Supabase Auth"]
    SA["Server actions (actions.ts)"]
    EX["runExtraction"]
    PO["policy + chase + digest"]
    CRON["/api/cron/remind"]
    CSV["/tasks/export"]
    DB[("db.ts: Supabase / JSON")]
    MAIL["email.ts"]
  end
  GEM["Gemini Flash Lite / Flash"]
  BRV["Brevo SMTP API"]

  PM --> PX --> SA
  SA --> EX
  EX -->|"ekstraksi JSON"| GEM
  EX -->|"kutipan wajib >= 20 kar"| DB
  CRON --> PO --> DB
  PO -->|"ringkasan Senin WIB"| MAIL
  SA --> DB
  SA --> MAIL --> BRV
  PM --> CSV --> DB
  MB --> SA
```

Kode diorganisasikan berdasarkan domain fitur dengan arah ketergantungan satu
arah (`src/app` → `src/features` → `src/lib` & `src/components`). Komponen
antarmuka hanya membaca dan merender data, sementara seluruh mutasi wajib
melewati *Server Actions* (`src/app/actions.ts`). Prinsip arsitektur utamanya
adalah **pemisahan tegas antara AI dan aturan bisnis**: model bahasa hanya
dipakai untuk menyaring komitmen dari teks bebas, sedangkan penghitungan
tanggal, pencocokan pemilik, jadwal penagihan, eskalasi, serta penutupan tugas
dijalankan oleh kode deterministik yang diuji secara unit.

Seluruh akses data disatukan di balik modul `src/lib/db.ts` dengan antrean
penulisan berurutan (*serialized write queue* pada `mutate()`) dan dua adapter
berantarmuka identik:

1. **Adapter produksi (`supabase-store.ts`):** menyimpan data pada lima tabel
   relasional (`people`, `meetings`, `tasks`, `events`, `approvals`) yang dijaga
   *check constraint* status serta indeks unik parsial `approvals_pending_unique`
   (`WHERE status = 'pending'`) lengkap dengan pemulihan otomatis saat terjadi
   bentrok penulisan (`23505`).
2. **Adapter lokal (`file-store.ts`):** berkas JSON lokal sebagai jalur
   pengembangan, pengujian terisolasi, dan cadangan demo tanpa jaringan.

Penjadwal harian (`/api/cron/remind`, dijadwalkan `0 9 * * *` UTC atau 16.00 WIB
melalui `vercel.json`) mengevaluasi jam kerja dan keterlambatan secara eksplisit
dalam zona waktu `Asia/Jakarta` (`Intl.DateTimeFormat`). Penjadwal tidak pernah
mengirim pesan pengingat secara langsung, melainkan hanya menulis usulan
`pending` ke Gerbang 2. Khusus setiap hari Senin WIB, endpoint yang sama juga
menjalankan ringkasan mingguan deterministik (`digest.ts`) ke PM aktif dengan
melewati domain `.test`. Pada pengiriman email transaksional melalui **Brevo**
(`src/lib/email.ts`), status tugas baru dimajukan setelah pengiriman berhasil;
bila pengiriman gagal, sistem mencatat kejadian `send_failed` dan mempertahankan
usulan tetap `pending` agar dapat dicoba ulang tanpa kehilangan status.

### D.2 Alur pengguna dan interaksi agen

```
Transkrip rapat
  │  runExtraction: model -> validasi Zod -> isGrounded -> aturan tanggal/pemilik
  ▼
Draft tugas ──Gerbang 1 (review PM)──► Tugas aktif (assigned / unassigned)
                                              │
                                  cron harian / permintaan anggota
                                              ▼
                          Usulan pengingat, eskalasi, atau perpanjangan
                                              │
                                    Gerbang 2 (persetujuan PM)
                                              ▼
                            Email Brevo + tautan bertoken (m / v)
                                              │
                               selesai (+bukti) / terhambat / perpanjangan
                                              ▼
                                        Jejak audit
```

Siklus status tugas mengikuti mesin keadaan berikut (keterlambatan diturunkan
secara dinamis dari selisih tanggal kalender `Asia/Jakarta`, bukan disimpan
sebagai status statis):

```
draft ──(Gerbang 1)──► assigned ──► nudged ──► escalated ──► done (wajib bukti)
  │                       │  └──► blocked ────────▲
  │                       └─────► unassigned (tanpa pemilik, tidak ditagih)
  └──────────────────► dropped
```

Di **Gerbang 1**, PM meninjau setiap draf tugas beserta kutipan sumbernya,
mengubah pemilik atau tenggat, atau membuang usulan yang tidak relevan. Di
**Gerbang 2**, PM meninjau, menyunting subjek/isi pesan pengingat atau eskalasi,
serta menyetujui atau menolak permintaan perpanjangan tenggat dari anggota
sebelum perubahan berlaku.

### D.3 Spesifikasi integrasi AI

- **Rantai model:** `GEMINI_MODEL_PRIMARY` (default `gemini-3.5-flash-lite`) →
  `GEMINI_MODEL_FALLBACK` (default `gemini-3.5-flash`) dengan `temperature: 0`
  dan batas waktu 20 detik per panggilan (`AbortController`).
- **Fallback deterministik non-AI:** `extractFallback()` berbasis pola kata
  kerja komitmen, resolusi pembicara/nama, dan parser tanggal bahasa Indonesia.
  Aktif otomatis saat `GEMINI_API_KEY` kosong atau seluruh model gagal, dengan
  skor keyakinan dibatasi maksimal `0,7`.
- **Langkah jejak agen (*agent trace*):** `transcript.extract_tasks`,
  `people.search`, `calendar.check`, dan `tasks.similar` (kemiripan Jaccard ≥
  `0,5` terhadap tugas terbuka untuk menandai komitmen berulang).
- **Kontrak keluaran & anti-halusinasi:** JSON `{ tasks: [{ title, owner_name,
  due_date, priority, quote, confidence }] }` divalidasi skema `ProposalSchema`
  (Zod), lalu disaring `isGrounded()` yang mewajibkan `quote` cocok persis
  sebagai potongan transkrip minimal 20 karakter setelah normalisasi. Usulan
  yang gagal validasi atau kutipan langsung dibuang sebelum masuk database.
- **Ambang keyakinan:** usulan dengan `confidence < 0,6` diberi penanda
  peringatan dan ditolak di klien maupun server (`gate1.ts`) bila dicoba
  disetujui massal tanpa centang konfirmasi per baris.

Hasil evaluasi pada 15 transkrip sintetis (26 tugas berlabel, 24 tenggat
diharapkan; lihat `docs/16` dan `data/eval/results/hasil-2026-12-17.json`):
presisi **1,000**, recall **1,000**, akurasi pemilik **1,000**, akurasi tanggal
**1,000**, dan kutipan sah **1,000**.

### D.4 Desain keamanan dan kendali akses

Keamanan Louis dirancang berlapis mengikuti prinsip *least privilege* dan
*fail-closed* di lingkungan produksi:

1. **Autentikasi SSR & Otorisasi Peran (`@supabase/ssr`):** mendukung masuk
   dengan Google OAuth maupun Email/Password melalui `/auth/callback` (dilengkapi
   sanitasi path `next` anti-*open redirect*) dan penyegaran kuki sesi pada
   `src/proxy.ts`. Seluruh aksi tulis pengelola di `src/app/actions.ts`
   memverifikasi sesi pengguna aktif berperannya `pm` (`people.role = 'pm'` dan
   `people.active = true`), serta mencatat nama PM yang sedang masuk sebagai
   aktor pada tabel `events`. Saat `NEXT_PUBLIC_SUPABASE_ANON_KEY` tidak diisi,
   sistem menyediakan mode demo terbuka agar alur tetap dapat diuji tanpa akun.
2. **Isolasi Database dengan Row Level Security (RLS):** RLS diaktifkan pada
   seluruh tabel Postgres dan hak akses dicabut sepenuhnya dari peran publik
   (`REVOKE ALL ... FROM anon, authenticated`). Akses penyimpanan hanya terjadi
   di server melalui `SUPABASE_SERVICE_ROLE_KEY` yang tidak pernah diekspos ke
   sisi klien.
3. **Token Tugas HMAC-SHA256 Terpisah Peran (`src/lib/token.ts`):** tautan
   `/t/[token]` ditandatangani dengan HMAC-SHA256 (32 karakter *base64url*) dan
   diverifikasi memakai perbandingan waktu konstan (`timingSafeEqual`). Token
   mengikat ID tugas sekaligus ruang lingkup peran: token `m` (*member*) hanya
   mengizinkan pemilik memperbarui satu tugas terkait, sedangkan token `v`
   (*view*) pada email eskalasi atasan bersifat **hanya-baca** sehingga atasan
   tidak dapat menutup tugas atas nama pemilik. Pada `NODE_ENV=production`,
   `resolveTokenSecret()` menolak nilai rahasia kosong atau *placeholder*.
4. **Proteksi Cron, Sanitasi Ekspor, dan Pembatasan Agen:** `/api/cron/remind`
   mewajibkan `Authorization: Bearer <CRON_SECRET>` dan gagal tertutup di
   produksi bila rahasia belum dipasang (`src/lib/cron-auth.ts`). Endpoint
   unduhan `/tasks/export` menerapkan pelolosan RFC 4180 dan netralisasi awalan
   *CSV formula injection* (`=`, `+`, `-`, `@`, tab, CR). Model AI sendiri tidak
   pernah diberi akses tulis langsung ke database maupun kanal pengiriman email.

### D.5 Tech stack

| Komponen | Versi | Lisensi | Fungsi utama |
| --- | --- | --- | --- |
| Next.js | 16.5.1 | MIT | App Router, Server Components, Server Actions, Proxy |
| React | 19.3.1 | MIT | Antarmuka pengguna |
| TypeScript | 5.x (`strict`) | Apache-2.0 | Keamanan tipe statis |
| Tailwind CSS | 4.3.5 | MIT | Penataan antarmuka |
| Zod | 4.6.7 | MIT | Validasi kontrak keluaran AI |
| Vercel AI SDK (`ai`) | 7.1.1 | Apache-2.0 | Pemanggilan model bahasa |
| `@ai-sdk/google` | 4.0.133 | Apache-2.0 | Integrasi Google Gemini API |
| `@supabase/supabase-js` | 2.120.0 | MIT | Adapter penyimpanan Postgres |
| `@supabase/ssr` | 0.12.7 | MIT | Sesi autentikasi SSR & kuki |
| Brevo HTTP API | v3 | Layanan eksternal | Pengiriman email transaksional (opsional) |
| Vitest & Playwright | 5.1.2 / 1.65.2 | MIT / Apache-2.0 | Pengujian unit/beban & tangkapan layar |

### D.6 Batasan teknis yang diakui

1. Evaluasi ekstraksi saat ini masih berbasis 15 transkrip sintetis (`data/eval`)
   dan belum diuji pada korpus transkrip rapat nyata berskala besar; transkrip
   juga dipotong pada 12.000 karakter per rapat.
2. Penulisan `save()` pada adapter Supabase masih memperbarui seluruh snapshot
   tabel (belum atomik per baris/entitas), sehingga ditujukan untuk beban satu
   tim kecil dengan satu penulis aktif.
3. Autentikasi dan peran `pm`/`member` masih beroperasi dalam satu ruang kerja
   (*single-workspace*), belum mendukung isolasi multi-organisasi (*multi-tenant*)
   per rapat, serta penjaga duplikasi ringkasan mingguan masih disimpan di
   memori proses.
4. Masukan rapat masih berupa teks transkrip (belum mencakup transkripsi audio
   otomatis maupun kalender libur nasional).

Setiap batasan di atas telah dipetakan ke rencana tindak lanjut pada `docs/11`
dan `docs/18`.

## E. Rencana Pengerjaan

### E.1 Pembagian peran teknis

Pengembangan dikerjakan secara paralel pada satu repositori bersama
(`main` produksi, `dev` integrasi, satu PR per tujuan dengan CI wajib hijau dan
review silang antaranggota):

| Anggota | Alur kerja | Tanggung jawab utama |
| --- | --- | --- |
| **Habibi** | W1 — Ketua & agen AI | Desain prompt, kontrak keluaran Zod, rantai model + fallback, evaluasi model (`docs/16`), integrasi PR, dan rilis produksi. |
| **Bryant** | W2 — Backend & infrastruktur | Penyimpanan Supabase Postgres + migrasi SQL, autentikasi Supabase & guard PM, email transaksional Brevo, penjadwal cron + ringkasan mingguan WIB, ekspor CSV, dan CI. |
| **Radit** | W3 — Frontend & UX | Antarmuka dasbor PM, Gerbang 1 & Gerbang 2, halaman anggota bertoken, halaman login/tim, PWA ringan, aksesibilitas, dan eksekusi desain poster. |
| **Rafli** | W4 — Data, QA, materi | Data seed & dataset uji sintetis (15 transkrip), pengujian otomatis dan QA matrix, sinkronisasi dokumen, naskah video demo, spesifikasi poster, serta draf proposal bagian masalah, rencana, dampak, kesimpulan, dan lampiran. |

Review silang diterapkan sejak awal (backend meninjau kode agen, ketua meninjau
kode frontend, dan seluruh perubahan melewati pemeriksaan `lint`, `typecheck`,
`test`, `build`, serta `smoke`) agar tidak ada bagian sistem yang hanya dipahami
satu orang.

### E.2 Jadwal pengerjaan

| Periode | Tahap | Target dan bukti keluaran |
| --- | --- | --- |
| 7–9 Des 2026 | Administrasi & fondasi awal | Pendaftaran lomba, scaffold Next.js 16 + TypeScript strict, skema 5 koleksi, seed sintetis, dan aturan agen (`AGENTS.md`). |
| 10–16 Des 2026 | Inti agen & penyimpanan produksi | Ekstraksi dengan kutipan wajib, Gerbang 1 & Gerbang 2, migrasi Supabase Postgres (`0001`–`0004`), deploy publik di Vercel, serta perbaikan UX desain baru. |
| 17–23 Des 2026 | Evaluasi model & fitur lanjutan | Perluasan dataset ke 15 transkrip + akurasi tanggal otomatis, penyetelan prompt (evaluasi 17 Des 2026: seluruh metrik `1,000`), migrasi email ke Brevo, fondasi Auth Supabase, ringkasan Senin WIB, ekspor CSV, dan PWA. |
| 24–30 Des 2026 | QA menyeluruh & materi lomba | QA matrix (`docs/qa/qa-matrix.md`), pengujian tambahan, penutupan UI autentikasi/tim/perpanjangan 1–7 hari, penyusunan proposal final, dan desain poster `1080 × 1350 px`. |
| 31 Des–3 Jan 2027 | Pematangan & latihan | Audit aksesibilitas, pembersihan data demo, uji seluruh tautan dalam mode incognito, dan latihan tanya jawab (`docs/15`). |
| 4–6 Jan 2027 | Rekaman video & pengumpulan | Rekaman video demo 150 detik satu take (`docs/21`), verifikasi surat orisinalitas, dan unggah 6 berkas/tautan sebelum 6 Jan 2027 pukul 23.59 WIB. |

### E.3 Risiko utama dan mitigasi

Dua risiko teknis terbesar beserta mitigasi yang diterapkan sejak tahap awal:

1. **Konsistensi penyimpanan produksi.** Berkas JSON lokal tidak aman untuk
   lebih dari satu proses server. Mitigasi: seluruh akses data dipusatkan di
   satu antarmuka (`src/lib/db.ts`) dengan adapter Supabase Postgres untuk
   produksi, migrasi SQL terurut (`0001`–`0005`), indeks unik parsial untuk
   mencegah usulan pending ganda, serta Row Level Security aktif dengan akses
   service role hanya di server.
2. **Ketergantungan model bahasa dan risiko halusinasi.** Layanan model pihak
   ketiga dapat mengalami batas kuota, gangguan, atau menghasilkan komitmen
   fiktif. Mitigasi: rantai fallback `Gemini Flash Lite → Gemini Flash →
   ekstraksi rule-based deterministik`, validasi skema Zod, penjaga kutipan
   `isGrounded()` minimal 20 karakter, `temperature: 0`, serta kewajiban dua
   gerbang persetujuan manusia sebelum tugas aktif atau pesan dikirim.

## F. Dampak dan Keberlanjutan

### F.1 Tolok ukur keberhasilan

Dampak Louis diukur lewat empat indikator operasional yang langsung mencerminkan
masalah tindak lanjut rapat (`docs/01`):

1. **Tingkat penyelesaian tugas dalam 7 hari** — persentase komitmen rapat yang
   ditutup dengan bukti dalam tujuh hari sejak disetujui di Gerbang 1.
2. **Waktu PM untuk menagih per minggu** — total waktu yang dihabiskan project
   manager untuk memeriksa progres dan mengirim pengingat manual.
3. **Jumlah tugas berulang yang tertangkap** — komitmen lama yang terdeteksi
   kemiripannya (`tasks.similar`) sebelum rapat berikutnya dimulai.
4. **Rasio usulan yang dibuang di Gerbang 1** — menjaga relevansi ekstraksi
   tanpa menghilangkan peran pengawasan manusia (rasio diharapkan rendah, namun
   tidak nol karena nol menandakan reviewer tidak benar-benar memeriksa).

### F.2 Metode pengukuran dampak

Pengukuran dilakukan melalui uji coba (*pilot*) terhadap **dua tim** selama dua
pekan berurutan:

- **Minggu 1 (baseline tanpa Louis):** mencatat seluruh *action item* dari rapat
  rutin, waktu yang dipakai PM untuk menagih, dan persentase tugas yang tuntas
  dalam 7 hari.
- **Minggu 2 (memakai Louis):** menjalankan alur penuh dari transkrip, Gerbang 1,
  penjadwal harian, Gerbang 2, hingga penutupan lewat tautan bertoken, lalu
  membandingkan keempat indikator terhadap Minggu 1.

### F.3 Potensi implementasi

Karena anggota tim tidak perlu membuat akun atau mengunduh aplikasi baru—cukup
membuka satu tautan bertoken untuk menandai selesai dengan bukti, terhambat,
atau meminta perpanjangan—hambatan adopsi Louis tetap rendah pada berbagai tipe
organisasi:

- **Agensi digital kecil (15–40 orang):** segmen utama dengan 8–15 rapat klien
  per minggu dan banyak utas komitmen paralel.
- **Tim produk dan operasional internal:** tim lintas fungsi dengan rapat sprint
  atau sinkronisasi mingguan yang membutuhkan jejak audit keputusan.
- **Sekretariat organisasi dan unit kerja kampus:** kepanitiaan atau organisasi
  yang sering kehilangan tindak lanjut antarrapat karena pergantian penanggung
  jawab.

Dari sisi biaya operasional, arsitektur Louis memanggil model bahasa maksimal
satu kali per rapat (dengan batas 12.000 karakter) dan memakai model ringan
(`Gemini Flash Lite`) serta fallback deterministik, sehingga biaya pemakaian
tetap rendah dan dapat diprediksi.

### F.4 Rencana keberlanjutan pasca-lomba

Setelah versi kompetisi dibekukan, pengembangan diarahkan sesuai backlog pada
`docs/18 Feature Sprint.md` dalam empat tahap prioritas:

1. **Kesiapan produksi multi-pengguna:** autentikasi PM (magic link), otorisasi
   per rapat, penulisan Supabase Postgres secara atomik per perubahan, *rate
   limiting* ekstraksi, serta retensi transkrip 90 hari.
2. **Masukan lebih kaya dan privasi:** unggah audio dengan transkripsi otomatis
   (Whisper) dan penyaringan nama peserta sebelum transkrip dikirim ke model.
3. **Penagihan adaptif dan integrasi:** jadwal pengingat per tugas, *snooze*,
   pemeriksaan hari libur nasional/cuti melalui kalender, serta kanal notifikasi
   tambahan (seperti Telegram) bila dibutuhkan pengguna nyata.
4. **Mutu agen berkelanjutan:** menjalankan evaluasi ekstraksi otomatis di CI
   setiap perubahan prompt, mencatat versi prompt beserta metriknya, dan
   mendeteksi kontradiksi antartugas.

## G. Kesimpulan dan Saran

### G.1 Kesimpulan

Louis menjawab celah tindak lanjut pascarapat pada tim agensi digital kecil
dengan memisahkan peran AI dan kode secara tegas: model bahasa hanya menyaring
komitmen dari transkrip, sedangkan perhitungan tanggal, penentuan pemilik,
aturan penagihan, dan jejak audit dijalankan secara deterministik. Seluruh aksi
yang berdampak pada orang lain selalu melewati dua gerbang persetujuan manusia
(verifikasi usulan di Gerbang 1 dan persetujuan pengiriman di Gerbang 2),
sementara anggota tim cukup membuka satu tautan bertoken untuk menutup tugas
dengan bukti tanpa perlu memasang aplikasi baru. Hasil evaluasi pada 15
transkrip sintetis (26 tugas berlabel, 17 Desember 2026) menunjukkan peningkatan
dari run awal 8 Desember 2026 (10 kasus; presisi dan recall `0,941`) menjadi
presisi `1,000`, recall `1,000`, akurasi pemilik `1,000`, akurasi tanggal
`1,000`, dan kutipan sah `1,000` dengan nol usulan tanpa kutipan yang lolos.

### G.2 Batasan teknis yang diakui

Beberapa batasan tetap diakui secara terbuka pada versi kompetisi ini:

1. **Dataset evaluasi masih sintetis.** Pengujian baru mencakup 15 transkrip
   sintetis (`data/eval/`) dan belum diukur pada transkrip rapat klien nyata
   berskala besar maupun bahasa daerah/singkatan lokal.
2. **Penulisan penyimpanan belum atomik per baris.** Adapter Supabase Postgres
   saat ini menulis snapshot koleksi penuh sehingga lebih sesuai untuk volume
   tim kecil dengan satu penulis bersamaan.
3. **Masukan teks dan kalender dasar.** Transkripsi audio otomatis serta
   pengecekan hari libur nasional/cuti belum tersedia; jadwal kerja baru
   memeriksa jam kerja `Asia/Jakarta` dan akhir pekan.
4. **Mode demo terbuka.** Saat variabel autentikasi tidak dipasang pada
   lingkungan demo, aplikasi berjalan pada akun PM demo agar juri dapat
   mencoba alur secara langsung.

### G.3 Saran penyempurnaan

Untuk pengembangan pasca-lomba menuju penggunaan produksi skala lebih besar,
tim merekomendasikan tiga langkah prioritas:

1. **Evaluasi otomatis berkelanjutan pada data nyata berizin**, termasuk
   pencatatan versi prompt dan metriknya di CI setiap kali prompt diubah.
2. **Penyaringan data pribadi (*anonymization*) sebelum ekstraksi**, mengganti
   nama peserta dan entitas sensitif dengan penanda sementara sebelum transkrip
   dikirim ke layanan model pihak ketiga.
3. **Penulisan Postgres atomik per entitas serta integrasi hulu–hilir**,
   meliputi transaksi/RPC per tabel, transkripsi audio otomatis (Whisper), dan
   integrasi kalender kerja untuk hari libur nasional.

## H. Daftar Pustaka

Hanya rujukan yang benar-benar dipakai saat mengembangkan dan menilai karya.

[1] Vercel, "Next.js Documentation," 2026. [Online]. Tersedia:
https://nextjs.org/docs

[2] Vercel, "AI SDK Documentation," 2026. [Online]. Tersedia:
https://ai-sdk.dev/docs

[3] Google, "Gemini API Documentation," 2026. [Online]. Tersedia:
https://ai.google.dev/gemini-api/docs

[4] Supabase, "Supabase Documentation: Auth, Database, and Row Level Security,"
2026. [Online]. Tersedia: https://supabase.com/docs

[5] W3C, "Web Content Accessibility Guidelines (WCAG) 2.2," W3C
Recommendation, 2023. [Online]. Tersedia: https://www.w3.org/TR/WCAG22/

[6] OWASP Foundation, "OWASP Application Security Verification Standard
(ASVS)," 2025. [Online]. Tersedia:
https://owasp.org/www-project-application-security-verification-standard/

[7] Brevo, "Transactional Email API Documentation," 2026. [Online]. Tersedia:
https://developers.brevo.com/docs/send-a-transactional-email

[8] Jitsi, "Jitsi Meet Public Service," 2026. [Online]. Tersedia:
https://meet.jit.si

## I. Lampiran

### Lampiran 1 — Tangkapan layar aplikasi produksi

![Dasbor Louis](../screenshots/dasbor.png)
*Gambar I.1 Dasbor utama PM menampilkan baris alur empat tahap, daftar tugas prioritas, dan daftar rapat.*

![Jejak agen dan Gerbang 1](../screenshots/jejak-agen.png)
*Gambar I.2 Panel jejak empat tool agen dan Gerbang 1 dengan kutipan sumber serta skor keyakinan tiap usulan.*

![Gerbang 2 persetujuan](../screenshots/persetujuan.png)
*Gambar I.3 Gerbang 2 menampilkan kutipan transkrip dan draf pesan yang dapat disunting sebelum disetujui atau ditolak.*

![Halaman anggota bertoken](../screenshots/anggota.png)
*Gambar I.4 Halaman anggota melalui tautan bertoken untuk menutup tugas dengan bukti, melapor terhambat, atau mengajukan perpanjangan.*

### Lampiran 2 — Diagram teknis (ERD penyimpanan & state machine tugas)

```mermaid
erDiagram
  people ||--o{ tasks : owns
  people ||--o{ people : manages
  meetings ||--o{ tasks : extracts
  tasks ||--o{ events : logs
  tasks ||--o{ approvals : proposes

  people {
    text id PK
    text name
    text email
    text manager_id FK
    text role
    boolean active
  }
  meetings {
    text id PK
    text title
    date date
    text status
  }
  tasks {
    text id PK
    text meeting_id FK
    text owner_id FK
    date due_date
    text status
    numeric confidence
  }
  events {
    text id PK
    text task_id FK
    text type
    text actor
    timestamptz at
  }
  approvals {
    text id PK
    text task_id FK
    text kind
    text status
    date proposed_due_date
  }
```

*Gambar I.5 Entity-Relationship Diagram lima tabel penyimpanan produksi pada Supabase Postgres.*

### Lampiran 3 — Potongan kode inti (6 baris, monospace 10 pt)

Sumber: `src/lib/ai/grounding.ts` — penjaga kutipan wajib anti-halusinasi.

```ts
/** Kutipan wajib benar-benar ada di transkrip. Ini penjaga anti-halusinasi. */
export function isGrounded(quote: string, transcript: string): boolean {
  const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
  const q = norm(quote).replace(/^[^:]{1,25}:\s*/, '');
  return q.length >= 20 && norm(transcript).includes(q);
}
```

---

### Catatan perakitan proposal final (untuk Habibi — `H5`)

- Bagian **B** (`docs/proposal/B-latar-belakang.md`), **E** (`E-rencana-pengerjaan.md`),
  **F** (`F-dampak-keberlanjutan.md`), **G** (`G-kesimpulan-saran.md`), dan **I**
  (`I-lampiran.md`) sudah siap di `docs/proposal/`.
- Bagian **D** (`D-rancangan-teknis.md`) sedang diselaraskan oleh Bryant (PR #114);
  bagian **C** (Solusi yang Ditawarkan) dan **H** (Daftar Pustaka IEEE) dirakit
  bersama Habibi sesuai kerangka `docs/20`.
