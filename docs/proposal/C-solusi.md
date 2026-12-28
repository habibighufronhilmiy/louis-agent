# Draf bagian C - Solusi yang Ditawarkan

Untuk ditempel ke proposal (bagian C), target ±1,5 halaman (Times New Roman 12,
spasi 1,5).

## C.1 Bentuk produk

Louis adalah aplikasi web satu *codebase* (Next.js 16 App Router di Vercel)
dengan dua wajah: **dasbor pengelola** untuk project manager (PM) dan **halaman
anggota bertoken** (`/t/<token>`) yang cukup dibuka lewat browser tanpa memasang
aplikasi atau membuat akun. Di samping keduanya, agen berjalan di sisi server:
menyaring komitmen dari transkrip, memeriksa kutipan dan pemilik, lalu
mengusulkan pengingat atau eskalasi sesuai aturan kode.

## C.2 Fitur utama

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

## C.3 Keunggulan dibanding solusi eksisting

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

## C.4 Pembagian peran manusia, agen, dan kode

| Pekerjaan | Agen (model) | Kode deterministik | Manusia |
| --- | --- | --- | --- |
| Menyaring komitmen dari transkrip | Ya | Pemeriksaan kutipan & skema | Memutuskan pemilik di Gerbang 1 |
| Menghitung tenggat & pekerjaan | Tidak | Tanggal `Asia/Jakarta`, akhir pekan, tenggat lampau | Boleh mengubah di Gerbang 1 |
| Menentukan kapan menagih | Tidak | `policy.ts` + `chase.ts` | Menyetujui/menolak di Gerbang 2 |
| Mengirim email / undangan | Tidak | Template + Brevo + `decideApproval` | Menyetujui isi pesan |
| Menutup tugas | Tidak | Token HMAC peran `m`/`v`, wajib bukti | Pemilik tugas |
