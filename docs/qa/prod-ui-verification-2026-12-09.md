# Verifikasi QA UI Produksi — 9 Desember 2026

Target uji: `https://louis-agent.vercel.app` (branch produksi live pasca-redesign PR #43/#45).
Tujuan: menutup langkah verifikasi interaksi UI publik pada `docs/00` dan `docs/13` Fase 8.

## 1. Smoke check CLI

Perintah: `SMOKE_BASE_URL=https://louis-agent.vercel.app npm run smoke`

| Route | Status | Hasil |
| --- | --- | --- |
| `/` | `200` | lulus |
| `/meetings/new` | `200` | lulus |
| `/tasks` | `200` | lulus |
| `/approvals` | `200` | lulus |
| `/audit` | `200` | lulus |

## 2. Verifikasi interaksi UI langsung

| Alur | Route | Hasil | Catatan observasi |
| --- | --- | --- | --- |
| Dasbor | `/` | Lulus | Header hijau, baris alur 4 tahap (`4 usulan`, `8 ditagih`, `3 menunggu kamu`, `1 selesai`), daftar *Perlu perhatian* dan *Rapat* tampil tanpa galat konsol. |
| Gerbang 2 — setujui pengingat | `/approvals` → `/approvals?queued=1` | Lulus | Kutipan sumber dan form pesan editable tampil. Klik **Setujui dan kirim** pada *"Siapkan sisa aset foto produk"* menampilkan banner jujur: `"Keputusan tersimpan. Email belum dikonfigurasi, jadi pengingat hanya tercatat di audit dan inbox."`; antrean turun `3 -> 2` dan masuk ke *Keputusan terakhir*. |
| Jejak audit | `/audit` | Lulus | Baris teratas langsung mencatat keputusan baru: `Dinda Pratiwi` — *"Pengingat disetujui untuk bagas@studio.test"* pada tugas *"Siapkan sisa aset foto produk"*. |
| Rapat baru (contoh) | `/meetings/new?sample=1` | Lulus | Textarea transkrip terisi otomatis contoh 10 baris; tombol **Simpan dan ekstrak** tampil (tidak disubmit agar data demo tetap rapi). |
| Daftar tugas & filter | `/tasks` | Lulus (daftar) / **Temuan QA** | Filter `Terbuka`, `Semua`, `Lewat tenggat`, `Selesai` berfungsi baik, namun tautan anggota bertoken `/t/<token>` tidak muncul di UI (lihat Temuan 1). |
| Penolakan token tak sah | `/t/t_01` | Lulus | Menampilkan `"Tautan tidak valid — Tautan ini hanya berlaku untuk satu tugas. Minta tautan baru dari pengelola rapat."` (guard HMAC aktif). |

## 3. Temuan QA yang perlu ditindaklanjuti

1. **[Tinggi — regresi demo] Tautan halaman anggota (`/t/<token>`) tidak muncul di UI `/tasks`.**
   - Gejala: `src/app/tasks/page.tsx` (pasca-redesign PR #42) hanya merender baris teks tugas tanpa tautan `<Link href="/t/...">` dan tanpa memanggil `signTaskToken(task.id)`.
   - Dampak: Pengguna atau juri yang mencoba demo langsung dari `https://louis-agent.vercel.app` (serta langkah 6 di `README.md`: *"Buka Tugas, salin tautan tugas"*) tidak memiliki cara membuka halaman anggota `/t/<token>` dari antarmuka.
   - Rekomendasi perbaikan (PR terpisah oleh W3/W4): tambahkan tautan **Buka tautan anggota** (`/t/${signTaskToken(task.id)}`) untuk tugas terbuka di `src/app/tasks/page.tsx` dan tambahkan test regresi.

2. **[Rendah — kejelasan teks] Banner mode demo menyebut "inbox" padahal tidak ada route `/inbox`.**
   - Gejala: Banner `/approvals?queued=1` menyatakan *"hanya tercatat di audit dan inbox"*, sedangkan `/inbox` mengembalikan `404`.
   - Rekomendasi: ganti frasa menjadi *"audit dan halaman Persetujuan"* di `src/features/approvals/notice.ts` (atau biarkan bila yang dimaksud adalah daftar *Keputusan terakhir* di `/approvals`).
