# Alur & Arsitektur

## Alur yang sama seperti EcoSort

Satu input masuk, diproses berlapis, diputuskan manusia, baru disimpan.

| EcoSort | Louis |
| --- | --- |
| Foto sampah | Transkrip rapat |
| `POST /api/classify` + Zod | `runExtraction` + Zod |
| AI router: model primer → fallback → aturan | Gemini primer → fallback → ekstraksi rule-based |
| Ambang keyakinan 0,35 | Ambang keyakinan 0,6 untuk approve massal |
| Verifikasi redeem oleh admin | Gate 1 (review tugas) dan gate 2 (pengingat/eskalasi) |

## Yang berbeda: state berjalan berhari-hari

```
draft → approved → assigned → nudged → overdue → escalated → done
                     ↑          │
                     └── extension_requested
blocked → escalated (langsung ke manusia)
```

Transisi hanya terjadi karena (a) manusia menyetujui, (b) cron mengusulkan, atau
(c) pemilik tugas membuka tautan bertoken. Louis tidak pernah memindahkan status
sendiri tanpa jejak.

## Tool yang dipanggil agen

| Tool | Fungsi |
| --- | --- |
| `transcript.extract_tasks` | Model mengubah transkrip jadi usulan berstruktur |
| `people.search` | Mencocokkan nama pemilik ke direktori |
| `calendar.check` | Menandai tenggat lampau atau jatuh di akhir pekan |
| `tasks.similar` | Mendeteksi tugas berulang dari rapat sebelumnya |
| `notify.email` | Mengirim pengingat/eskalasi (hanya setelah gate 2) |
| `schedule.reminder` | Cron harian menghitung siapa yang perlu ditagih |
| `audit.log` | Mencatat setiap aksi beserta aktornya |

## Penjaga anti-halusinasi

1. Setiap usulan wajib membawa `quote`.
2. `isGrounded()` menolak kutipan yang bukan potongan persis transkrip.
3. Usulan yang ditolak tidak pernah masuk database.
4. Keyakinan di bawah 0,6 ditandai dan tidak boleh di-approve massal.
5. Kalau semua model gagal, ekstraksi rule-based mengambil alih dengan
   keyakinan rendah — bukan menebak.

## Aturan penagihan (kode, bukan prompt)

- Maksimal 2 pengingat per tugas per 7 hari.
- Hanya di dalam jam kerja (09.00–17.00), kecuali mode demo.
- Pengingat pertama: H-1 atau saat tenggat lewat.
- Eskalasi: lewat 2 hari **dan** sudah pernah diingatkan.
- Tugas berstatus `blocked` tidak ditagih lagi; langsung diusulkan eskalasi.
- Tidak ada email tanpa persetujuan manusia.
