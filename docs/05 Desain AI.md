# 05 Desain AI

Dokumen ini adalah aturan main untuk bagian AI. Tujuannya satu: model hanya
boleh melakukan pekerjaan yang tidak bisa ditulis sebagai aturan, dan sisanya
harus berupa kode yang bisa diuji.

## Pembagian tugas

| Pekerjaan | Dikerjakan oleh | Alasan |
| --- | --- | --- |
| Menyaring komitmen dari bahasa bebas | Model | Tidak ada pola tetap |
| Mencatat suara rapat menjadi transkrip | Gemini Transcribe Live 1 | Sistem ASR khusus; fallback Web Speech API (mikrofon) atau ketik manual |
| Meringkas rapat untuk tampilan | Model + fallback deterministik | Hanya tampilan; tidak pernah mengubah tugas, pemilik, atau tenggat |
| Memilih tool dan urutan langkah | Kode | Urutan tetap, bisa diuji |
| Menghitung tanggal | Kode | Model sering salah hitung |
| Mencocokkan nama ke direktori | Kode | Butuh hasil yang bisa diprediksi |
| Memutuskan kapan menagih | Kode | Harus bisa dipertanggungjawabkan |
| Menyusun kalimat pengingat | Template | Nada harus konsisten |
| Menutup tugas | Manusia | Tanggung jawab tidak boleh didelegasikan |

Kesimpulan: **model hanya dipakai untuk ekstraksi dan ringkasan tampilan**.
Ringkasan rapat tidak pernah mengubah status, pemilik, tenggat, atau penagihan.
Pengingat dan eskalasi memakai template di `src/features/agent/messages.ts`.
Ini keputusan sadar, bukan keterbatasan.

## Rantai model

```
GEMINI_MODEL_PRIMARY (default gemini-3.5-flash-lite)
        │ gagal / kuota habis / output tidak valid
        ▼
GEMINI_MODEL_FALLBACK (default gemini-3.5-flash)
        │ gagal
        ▼
extractFallback() — aturan deterministik, keyakinan rendah
```

- Timeout 20 detik per model (`AbortController`).
- Tanpa `GEMINI_API_KEY`, rantai langsung ke fallback.
- Perpindahan model **tidak** dilakukan saat pemblokiran keamanan, hanya saat
  galat teknis atau keluaran tidak valid.
- Ringkasan rapat memakai rantai yang sama (`summarizeWithModel`) lalu
  `fallbackSummary()` deterministik (kalimat pembuka transkrip) bila keduanya
  gagal.
- Transkripsi langsung memakai `GEMINI_TRANSCRIBE_MODEL` (default
  `gemini-transcribe-live-1`) di luar rantai ekstraksi: audio 16 kHz PCM mono
  dikirim ke Gemini Live API lewat WebSocket dengan token efemeral sekali pakai
  dari server (API key tidak pernah ke browser). Bahasa `id-ID`, mode
  `VERBATIM`, kosakata khusus = nama anggota aktif. Sesi 10 menit disambung
  ulang otomatis tiap 9 menit; tidak ada pemisahan pembicara di mode live.
  Fallback: Web Speech API browser untuk mikrofon, atau ketik manual.

## Prompt (aturan yang mengikat model)

Prompt lengkap ada di `src/lib/ai/router.ts`. Aturannya:

1. Ambil **hanya** komitmen atau tugas yang eksplisit.
2. `quote` harus potongan persis dari transkrip, tanpa mengubah kata.
3. `due_date` hanya diisi bila transkrip menyebut waktu; hari ini diberikan
   eksplisit supaya model tidak menebak tahun.
4. `owner_name` hanya boleh dari daftar peserta yang dikirim. Bila komitmennya
   jelas tetapi pemiliknya tidak ada di daftar, tugas tetap dikeluarkan dengan
   `owner_name: null` agar manusia memilih pemilik di gerbang 1.
5. Jangan mengarang tugas; kalau tidak ada komitmen, kembalikan array kosong.
6. Maksimal 12 tugas.
7. Jawab hanya JSON, tanpa penjelasan.

Transkrip dipotong pada 12.000 karakter untuk menjaga biaya dan latensi.

Prompt ringkasan (`summaryPrompt` di `src/lib/ai/router.ts`) meminta maksimal 6
poin keputusan/pokok bahasan/tindak lanjut dalam Bahasa Indonesia, setiap poin
diawali `- `, tanpa menambah fakta, angka, nama, atau tanggal yang tidak ada di
transkrip. Ringkasan dibatasi 2.000 karakter.

## Kontrak keluaran

```json
{
  "tasks": [
    {
      "title": "Kirim revisi copy landing page",
      "owner_name": "Rani Kusuma",
      "due_date": "2026-12-11",
      "priority": 2,
      "quote": "Saya kirim revisi copy paling lambat Jumat.",
      "confidence": 0.86
    }
  ]
}
```

Divalidasi `ProposalSchema` (Zod): `title` 3–160 karakter, `due_date` harus
`YYYY-MM-DD` atau null, `priority` 1–3, `quote` 4–400 karakter, `confidence`
0–1. Keluaran yang gagal validasi dibuang, tidak diperbaiki diam-diam.

## Rantai pemeriksaan setelah model

Urutannya tetap dan tidak boleh diubah:

1. **Zod** — bentuk data.
2. **Grounding** — `isGrounded()`: normalisasi spasi dan huruf, buang prefiks
   pembicara, lalu cek substring; minimal 20 karakter. Usulan yang tidak lolos
   **dibuang**.
3. **Deduplikasi** — judul sama (setelah normalisasi) dibuang.
4. **Resolusi pemilik** — nama lengkap atau nama depan harus muncul di
   `owner_name` atau kutipan. Kalau tidak, pemilik dikosongkan dan ditandai.
5. **Pemeriksaan kalender** — tenggat lampau menurunkan keyakinan 0,15 dan
   diberi catatan; akhir pekan hanya dicatat.
6. **Deteksi berulang** — kemiripan Jaccard judul ≥ 0,5 dengan tugas terbuka.

## Aturan keyakinan

| Rentang | Perlakuan |
| --- | --- |
| ≥ 0,8 | Usulan normal |
| 0,6–0,79 | Usulan normal, tetap wajib lewat gate 1 |
| < 0,6 | Chip peringatan; tidak boleh disetujui massal tanpa dibaca |

"Disetujui massal" di gerbang 1 ditegakkan di dua tempat: server menolak seluruh
form bila ada usulan < 0,6 yang disimpan tanpa centang "sudah saya periksa"
(`src/features/meetings/gate1.ts`), dan form menahan diri sebelum terkirim supaya
suntingan judul/pemilik tidak hilang. Centang itu per usulan, bukan satu untuk
semua.

Fallback deterministik sengaja dibatasi maksimal 0,7. Artinya: tanpa model,
semua usulan tampil sebagai "perlu diperiksa". Itu disengaja supaya tidak ada
yang mengira hasil aturan sederhana setara hasil model.

## Yang tidak boleh dilakukan AI

1. Menutup tugas atau menyatakan tugas selesai.
2. Mengubah pemilik tugas tanpa manusia.
3. Mengirim pesan, email, atau webhook apa pun.
4. Mengarang tanggal, nama, atau kutipan.
5. Membuat tugas dari kalimat yang bukan komitmen (pertanyaan, usulan, candaan).
6. Menyentuh tugas milik rapat lain.
7. Membaca data di luar transkrip dan direktori yang diberikan.
8. Mengubah status anggota menjadi `done` tanpa bukti.
9. Mengubah dirinya sendiri (prompt, aturan, ambang) saat berjalan.
10. Mengarang keputusan atau tindak lanjut di ringkasan, atau menjadikan
    ringkasan sebagai sumber tugas (ekstraksi tetap dari transkrip).

## Mode gagal

| Kejadian | Perilaku |
| --- | --- |
| Kuota habis (429) | Pindah ke model fallback |
| Galat server / timeout | Pindah ke model fallback |
| JSON tidak valid | Buang keluaran model, pakai fallback |
| Kutipan tidak cocok | Usulan dibuang, dihitung di trace |
| Tidak ada kunci API | Fallback deterministik |
| Semua gagal | Fallback, keyakinan ≤ 0,7, semua ditandai |
| Token/WebSocket transkripsi gagal | Mikrofon: Web Speech API browser; audio tab: pesan + ketik manual |
| Ringkasan model gagal | `fallbackSummary()` dari kalimat pembuka transkrip |
| Sesi transkripsi 10 menit tercapai | Sambung ulang otomatis tiap 9 menit; transkrip tetap terkumpul |
| Transkripsi putus > 3 percobaan | Rekaman berhenti, transkrip sejauh ini tetap bisa disimpan |

## Biaya dan latensi

Satu ekstraksi = satu permintaan model (fallback hanya dipakai bila perlu).
Transkrip 12.000 karakter ≈ 3.000 token masukan. Dengan model Lite, satu rapat
jauh di bawah kuota gratis. Tidak ada panggilan model pada penjadwalan, halaman
anggota, atau audit. Ringkasan menambah satu permintaan singkat saat transkrip
disimpan. Gemini Transcribe Live 1 gratis di free tier (kuota 50.000 token per
menit, tanpa batas harian) dan dipakai hanya saat pengguna menekan **Mulai
mencatat**.

## Privasi

Transkrip berisi nama orang dan bisa berisi informasi klien. Untuk kompetisi,
semua data sintetis. Untuk penggunaan nyata, wajib: pemberitahuan dan
persetujuan peserta rapat sebelum dicatat, penyaringan nama sebelum dikirim ke
model, dan penyimpanan transkrip terpisah dari data pelanggan. Audio rapat
dialirkan langsung ke Gemini dari browser memakai token efemeral; Louis tidak
menyimpan berkas audio. Mode cadangan Web Speech API mengirim audio ke layanan
browser (mis. Google di Chrome), jadi hanya dipakai bila pengguna memilih
mikrofon dan Gemini tidak tersedia.

## Perubahan aturan

Setiap perubahan prompt, ambang, atau skema keluaran wajib disertai:
1. pembaruan dokumen ini,
2. penambahan kasus di `tests/ai/`,
3. catatan di `docs/17` bila mengubah perilaku yang sudah dinilai.

Tanpa ketiganya, perubahan dianggap belum selesai.
