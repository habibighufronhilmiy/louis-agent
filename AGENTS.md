# AGENTS.md

Panduan untuk siapa pun — manusia atau agen AI — yang bekerja di repositori ini.

Louis adalah agen tindak lanjut rapat: mengubah transkrip rapat menjadi tugas
berpemilik dan bertenggat, lalu menagihnya sampai selesai, dengan dua gerbang
persetujuan manusia. Next.js 16 (App Router) di Vercel, penyimpanan berkas JSON
yang akan dipindah ke Postgres, dan rantai model Gemini dengan fallback
deterministik.

## 1. Baca dokumen dulu

Semua dokumen produk dan teknis ada di `docs/`. Urutan membacanya:

1. `docs/00 Handover.md` — status, keputusan, risiko, langkah berikutnya.
   **Selalu baca ini lebih dulu.**
2. `docs/13 Implementation Plan.md` — rencana per fase dan urutan prioritas.
3. `docs/05 Desain AI.md` dan `docs/19 Aturan Penagihan.md` — aturan yang tidak
   boleh dilanggar saat menyentuh agen.
4. Dokumen lain sesuai tugas: PRD, arsitektur, data, API, UI-UX, struktur kode.

`docs/` adalah sumber kebenaran. Kalau mengubah perilaku, perbarui dokumen yang
relevan dan catat di `docs/00`.

## 2. Kepemilikan

| Alur kerja | Pemilik |
| --- | --- |
| W1 Agen AI & proposal teknis | Habibi (integrator; meninjau dan menggabungkan) |
| W2 Backend, penyimpanan, infra | Bryant |
| W3 Frontend & UX | Radit |
| W4 Data, QA, materi lomba | Rafli |

Satu orang meninjau pekerjaan orang lain sebelum digabungkan. Tidak ada bagian
yang hanya dipahami satu orang.

## 3. Aturan bahasa

- **Inggris** untuk hal teknis: nama variabel, nama berkas, route, kunci JSON,
  field Zod, env, komentar kode, test, commit, PR.
- **Indonesia** untuk yang dilihat pengguna: teks UI, pesan galat, prompt dan
  keluaran AI, dokumen di `docs/`, dan materi lomba.
- Tanggal dan angka mengikuti konvensi Indonesia pada UI (`7 Des 2026`).

## 4. Commit

Format: `<type>(<scope>): <ringkasan imperatif, huruf kecil, tanpa titik>`

Tipe: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`,
`chore`, `revert`.

Commit yang dibantu AI diakhiri trailer, misalnya:
`Co-Authored-By: Claude <noreply@anthropic.com>` atau nama alat yang dipakai.

Jangan menggabungkan beberapa perubahan yang tidak berhubungan dalam satu commit.

## 5. Branch, PR, dan persetujuan (PENTING)

```
main  -> produksi. Hanya menerima PR dari dev.
dev   -> integrasi. Hanya menerima PR dari feature/fix.
feature/<nama-fitur>, fix/<nama-bug>  -> selalu bercabang dari dev (kebab-case, Inggris)
```

Aturan:

1. Mulai fitur dari `dev` terbaru.
2. Sebelum sesi kerja dan sebelum membuka PR, tarik `dev` terbaru ke branch
   (`git pull origin dev`), selesaikan konflik, jalankan pemeriksaan.
3. Push branch, buka PR ke `dev` (`gh pr create --base dev`).
4. PR butuh CI hijau (typecheck, test, build) dan satu anggota lain mencoba
   perubahannya.

Ukuran dan cakupan PR:

- Satu PR = satu tujuan yang bisa dijelaskan dalam satu kalimat, termasuk test
  dan dokumen yang dibutuhkan tujuan itu.
- Beberapa commit boleh dalam satu PR, asal menuju tujuan yang sama.
- Jangan menggabungkan dua pekerjaan yang tidak berhubungan. Kalau judulnya butuh
  kata "dan", pecah.
- Patokan: di atas ±400 baris diff atau menyentuh beberapa modul tak berkaitan,
  pecah menjadi PR terpisah.
- Saat meninjau: cek CI lebih dulu. Kalau merah, minta diperbaiki tanpa membaca
  diff. Baru setelah hijau, baca perubahannya.
- PR yang menganggur lebih dari sehari: minta pemiliknya menarik `dev` terbaru
  sebelum digabungkan.

Aturan keras (agen AI WAJIB mematuhi):

- **Jangan pernah commit langsung ke `main` atau `dev`.**
- **Jangan pernah `git push --force` dan jangan rebase atau menulis ulang riwayat
  yang sudah di-push.** Sinkronkan dengan merge, bukan rebase.
- **Jangan pernah menggabungkan PR (ke `dev` maupun `main`) tanpa persetujuan
  eksplisit dari Habibi.** Agen boleh menyiapkan PR, tetapi harus menunggu
  persetujuan manusia sebelum merge.
- **Jangan pernah menghapus branch** (lokal atau remote) tanpa konfirmasi
  eksplisit dari Habibi atau pemilik PR. Termasuk `gh pr merge --delete-branch`,
  `git push --delete`, dan `git branch -D`.
- Sebelum mengubah kode, periksa branch aktif sudah sesuai pekerjaan. Kalau
  perlu branch baru, **minta Habibi mengonfirmasi nama dan basis branch** sebelum
  membuatnya.
- Agen AI tidak boleh push, merge, atau deploy tanpa persetujuan eksplisit
  pengguna. Tanya dulu.

## 6. Aturan khusus AI (inti produk)

1. **Model hanya untuk ekstraksi.** Pengingat, eskalasi, tanggal, pemilik,
   keputusan menagih, dan penutupan tugas adalah kode atau template. Jangan
   memindahkan pekerjaan itu ke prompt.
2. **Model id selalu dari env.** Rantai: `GEMINI_MODEL_PRIMARY` ->
   `GEMINI_MODEL_FALLBACK` -> `extractFallback()`. Pindah provider hanya pada
   429, 5xx, timeout, atau keluaran tidak valid. **Jangan** pindah pada
   pemblokiran keamanan.
3. **Setiap fitur AI wajib punya fallback non-AI.** Tanpa kunci API, aplikasi
   harus tetap berjalan.
4. **Kutipan wajib.** Setiap usulan membawa `quote`; `isGrounded()` menolak
   kutipan yang bukan potongan transkrip (minimal 20 karakter setelah
   normalisasi). Jangan menurunkan ambang ini tanpa test dan catatan di
   `docs/17`.
5. **Keyakinan rendah tidak boleh di-approve massal.** Ambang tampilan 0,6;
   fallback dibatasi 0,7.
6. **Agen tidak pernah:** menutup tugas, mengubah pemilik, mengirim email,
   menyentuh tugas rapat lain, atau mengubah aturannya sendiri saat berjalan.
7. **Jangan mengarang angka.** `docs/16` hanya diisi dari evaluasi yang benar-
   benar dijalankan. Data demo selalu sintetis; jangan menempelkan transkrip
   atau data pribadi nyata.
8. Setiap perubahan prompt, ambang, atau skema keluaran wajib disertai:
   pembaruan `docs/05`, test baru di `tests/ai/`, dan catatan di `docs/17`.

## 7. Batasan teknis

- TypeScript `strict: true`, Node ≥ 22.12.
- Semua akses penyimpanan lewat `src/lib/db.ts`. Jangan memakai `fs` atau
  `@supabase/supabase-js` di tempat lain. Saat menambah kolom, ubah adapter
  Supabase dan SQL migrasi bersamaan.
- `SUPABASE_SERVICE_ROLE_KEY` hanya di server. Jangan pernah memakai prefiks
  `NEXT_PUBLIC_` untuk kunci ini.
- Semua mutasi lewat server action di `src/app/actions.ts`. Komponen tidak
  menulis data.
- Semua panggilan model lewat `src/lib/ai/router.ts`. Jangan memanggil SDK
  langsung dari fitur.
- Tanggal kalender selalu `YYYY-MM-DD` lokal lewat `src/lib/date.ts`. **Jangan
  memakai `toISOString()` untuk tanggal kalender** — pernah menyebabkan bug
  sehari (lihat `docs/17` A-01).
- Token tautan tugas memakai HMAC di `src/lib/token.ts`. Jangan membuat token
  dengan format lain.
- Tidak ada rahasia di client. Hanya `.env.example` yang di-commit.
- Setiap library atau aset baru dicatat di `docs/12` pada PR yang sama.
- Tulis test lebih dulu untuk logika baru (Vitest, di `tests/`, mencerminkan
  `src/`).

## 8. Perintah

```bash
npm run dev        # server lokal
npm run typecheck  # tsc --noEmit
npm test           # vitest run
npm run build      # build produksi
npm run smoke      # cek route utama (server harus berjalan)
npm run seed       # hapus data demo, mulai ulang server
```

Jalankan `typecheck`, `test`, dan `build` sebelum push. Jangan push kalau salah
satunya gagal.

## 9. Arsitektur: berbasis fitur

```
src/
├─ app/          # route saja: halaman tipis + server actions
├─ components/   # UI bersama (ui.tsx)
├─ lib/          # inti bersama: db, ai/, token, env, date, format, types, seed
└─ features/     # satu modul per domain: agent, meetings, approvals, tasks
```

Aturan:

1. Arah dependensi: `app -> features -> lib/components`. `lib/` dan
   `components/` tidak boleh mengimpor `features/`.
2. `features/agent` diperlakukan sebagai modul inti: boleh diimpor
   `meetings`, `approvals`, dan `tasks`, tetapi `agent` hanya boleh mengimpor
   `lib/`.
3. `app/` tetap tipis. Halaman membaca data dan merender; logika di `features/`.
4. Komponen tidak menyentuh penyimpanan atau model secara langsung.
5. Tanpa barrel `index.ts`. Impor path berkas langsung.
6. Berkas kebab-case; komponen PascalCase. Test mencerminkan `src/`.

## 10. Definisi selesai

- `npm run typecheck`, `npm test`, `npm run build` hijau.
- Satu anggota lain mencoba perubahannya secara manual.
- Dokumen yang terdampak diperbarui; `docs/00` dicatat bila status proyek
  berubah.
- Tidak ada data pribadi, rahasia, atau angka karangan yang masuk ke repo.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
