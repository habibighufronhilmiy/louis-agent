# 12 Referensi & Sumber Data

## Library dan lisensi

| Paket | Lisensi | Dipakai untuk |
| --- | --- | --- |
| `next` | MIT | Framework, App Router, server actions |
| `react`, `react-dom` | MIT | UI |
| `zod` | MIT | Validasi keluaran model dan input |
| `@supabase/supabase-js` | MIT | Penyimpanan produksi (Supabase) |
| `@supabase/ssr` | MIT | Sesi autentikasi server & proxy Supabase |
| `ai` (Vercel AI SDK) | Apache-2.0 | Memanggil model |
| `@ai-sdk/google` | Apache-2.0 | Provider Gemini |
| `tailwindcss`, `@tailwindcss/postcss` | MIT | Styling |
| `vitest` | MIT | Pengujian |
| `eslint`, `eslint-config-next` | MIT | Lint |
| `playwright` | Apache-2.0 | Tangkapan layar dokumentasi |
| `typescript` | Apache-2.0 | Bahasa |

Semua dependensi dibaca langsung dari `package.json`. Tidak ada library UI
eksternal, tidak ada ikon pihak ketiga, tidak ada font berbayar.

## Layanan

| Layanan | Status | Catatan |
| --- | --- | --- |
| Google Gemini API | Opsional | Free tier cukup untuk demo; `GEMINI_API_KEY`. Ekstraksi + ringkasan memakai Flash/Flash-Lite; pencatatan rapat langsung memakai Gemini Transcribe Live 1 (free tier 50.000 TPM, token efemeral) |
| Web Speech API (browser) | Opsional | Fallback pengenalan suara mikrofon saat Gemini tidak tersedia; Chrome/Edge |
| Brevo | Opsional | Tanpa kunci, email tidak dikirim, hanya dicatat |
| Jitsi Meet publik | Opsional | Ruang video online `meet.jit.si/louis-<kode acak>`; tanpa API key, siapa pun yang punya tautan bisa bergabung |
| Vercel | Rencana | Deploy dan cron |
| Supabase/Postgres | Rencana | Pengganti penyimpanan JSON |

## Standar dan rujukan

- WCAG 2.2 AA — acuan aksesibilitas pada `docs/08`.
- OWASP ASVS ringkas — token, validasi masukan, rahasia hanya di server.
- Panduan Tech League 2026 — tema, ketentuan karya, kriteria penilaian.
- Dokumentasi Gemini API (termasuk Live API `gemini-transcribe-live-1` dan
  token efemeral) dan Vercel AI SDK.
- Spesifikasi Web Speech API dan Screen Capture API (`getDisplayMedia` untuk
  audio tab).

## Data

- **Semua data demo sintetis.** Empat orang fiktif (`@studio.test`), tiga
  transkrip karangan, sembilan tugas. Tidak ada data pribadi nyata.
- Tanggal seed dihitung relatif terhadap hari ini supaya demo selalu punya tugas
  yang lewat tenggat.
- Tidak ada dataset publik yang diunduh. Tidak ada scraping.

## Kalau nanti memakai data nyata

1. Transkrip rapat mengandung nama dan informasi klien. Wajib ada persetujuan
   peserta dan penyaringan nama sebelum dikirim ke model.
2. Simpan transkrip terpisah dari data pelanggan, dengan masa simpan yang
   ditentukan.
3. Untuk evaluasi, buat transkrip sintetis tambahan; jangan memakai rapat nyata
   tanpa izin tertulis.

## Kredit

Seluruh kode, desain, aturan, dan dokumen pada repositori ini dibuat untuk Tech
League 2026. Proyek tidak memuat kode, dataset, atau aset dari sumber pihak
ketiga selain library open-source yang tercantum di atas.

Deklarasi penggunaan alat bantu AI wajib muncul juga di Surat Pernyataan
Orisinalitas.
