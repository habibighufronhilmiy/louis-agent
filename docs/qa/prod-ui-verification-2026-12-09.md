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
| Gerbang 2 — setujui pengingat | `/approvals` → `/approvals?queued=1` | Lulus | Kutipan sumber dan form pesan editable tampil. Klik **Setujui dan kirim** pada *"Siapkan sisa aset foto produk"* menampilkan banner jujur: `"Keputusan tersimpan. Email belum dikonfigurasi, jadi pengingat hanya tercatat di audit dan halaman Persetujuan."`; antrean turun `3 -> 2` dan masuk ke *Keputusan terakhir*. |
| Jejak audit | `/audit` | Lulus | Baris teratas langsung mencatat keputusan baru: `Dinda Pratiwi` — *"Pengingat disetujui untuk bagas@studio.test"* pada tugas *"Siapkan sisa aset foto produk"*. |
| Rapat baru (contoh) | `/meetings/new?sample=1` | Lulus | Textarea transkrip terisi otomatis contoh 10 baris; tombol **Simpan dan ekstrak** tampil (tidak disubmit agar data demo tetap rapi). |
| Daftar tugas & filter | `/tasks` | Lulus (daftar) / **pernah ada temuan** | Filter `Terbuka`, `Semua`, `Lewat tenggat`, `Selesai` berfungsi baik. Tautan anggota bertoken sempat hilang setelah redesign (lihat Temuan 1) dan kini sudah tampil lagi sebagai tombol **Buka tautan anggota**. |
| Penolakan token tak sah | `/t/t_01` | Lulus | Menampilkan `"Tautan tidak valid — Tautan ini hanya berlaku untuk satu tugas. Minta tautan baru dari pengelola rapat."` (guard HMAC aktif). |

## 3. Temuan QA dan statusnya

1. **[Tinggi — regresi demo] Tautan halaman anggota (`/t/<token>`) tidak muncul di UI `/tasks`. — FIXED**
   - Gejala: `src/app/tasks/page.tsx` (pasca-redesign PR #42) hanya merender baris teks tugas tanpa tautan `<Link href="/t/...">` dan tanpa memanggil `signTaskToken(task.id)`.
   - Dampak: Pengguna atau juri yang mencoba demo langsung dari `https://louis-agent.vercel.app` (serta langkah 6 di `README.md`) tidak memiliki cara membuka halaman anggota `/t/<token>` dari antarmuka.
   - Perbaikan: `src/features/tasks/member-link.ts` menandatangani tautan hanya untuk tugas terbuka; `/tasks` merender tombol **Buka tautan anggota** dengan `aria-label` berisi judul tugas dan target sentuh 44 px.
   - Test regresi: `tests/tasks/member-link.test.ts` (10 test, lulus).
   - Branch: `fix/tasks-token-links`. Jangan merge PR ini sebelum PR fix tersebut masuk, supaya catatan regresinya tidak hilang.

2. **[Rendah — kejelasan teks] Banner mode demo menyebut "inbox" padahal tidak ada route `/inbox`. — FIXED**
   - Gejala: Banner `/approvals?queued=1` menyatakan *"hanya tercatat di audit dan inbox"*, sedangkan `/inbox` mengembalikan `404`.
   - Perbaikan: frasa diganti menjadi *"audit dan halaman Persetujuan"* di `src/features/approvals/notice.ts`; README langkah 5 disamakan.
   - Test regresi: `tests/approvals/notice.test.ts` menolak kata `inbox` dan mewajibkan "halaman Persetujuan".
   - Branch: `fix/approval-demo-notice`.

## 4. Angka test final

Diukur pada `fix/tasks-token-links` (isi PR #67) setelah kedua fix diterapkan:

- `npm test` → **76 lulus**, 1 skipped, 13 berkas uji (12 jalan, 1 dilewati).
- `tests/tasks/member-link.test.ts` menyumbang 10 test baru; `tests/approvals/notice.test.ts` bertambah asersi tanpa menambah jumlah test.
- `npm run typecheck`, `npm run lint`, dan `npm run build` hijau, sama seperti CI `verify` di PR #67 dan #66.

Angka ini berlaku untuk laporan tertanggal ini. `docs/15` dan `docs/plan.md` tidak lagi menyebut "32 test" lewat PR #55 yang menggantinya dengan rujukan ke hasil `npm test` terbaru, supaya tidak usang.
