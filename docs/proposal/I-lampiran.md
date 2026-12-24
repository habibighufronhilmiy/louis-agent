# Draf bagian I — Lampiran

Untuk ditempel ke proposal (bagian I), maksimal 5 halaman. Sesuai `docs/20`,
lampiran **tidak memuat narasi atau analisis** — hanya tangkapan layar dengan
keterangan satu baris, satu diagram teknis, dan satu potongan kode maksimal
10 baris (monospace 10 pt). Seluruh tangkapan layar memakai data sintetis tanpa
data pribadi nyata.

## Lampiran 1 — Tangkapan layar aplikasi produksi

![Dasbor Louis](../screenshots/dasbor.png)
*Gambar I.1 Dasbor utama PM menampilkan baris alur empat tahap, daftar tugas prioritas, dan daftar rapat.*

![Jejak agen dan Gerbang 1](../screenshots/jejak-agen.png)
*Gambar I.2 Panel jejak empat tool agen dan Gerbang 1 dengan kutipan sumber serta skor keyakinan tiap usulan.*

![Gerbang 2 persetujuan](../screenshots/persetujuan.png)
*Gambar I.3 Gerbang 2 menampilkan kutipan transkrip dan draf pesan yang dapat disunting sebelum disetujui atau ditolak.*

![Halaman anggota bertoken](../screenshots/anggota.png)
*Gambar I.4 Halaman anggota melalui tautan bertoken untuk menutup tugas dengan bukti, melapor terhambat, atau mengajukan perpanjangan.*

## Lampiran 2 — Diagram teknis (ERD penyimpanan & state machine tugas)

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

## Lampiran 3 — Potongan kode inti (6 baris, monospace 10 pt)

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

## Catatan perakitan proposal final (untuk Habibi — `H5`)

- Bagian **B** (`docs/proposal/B-latar-belakang.md`), **E** (`E-rencana-pengerjaan.md`),
  **F** (`F-dampak-keberlanjutan.md`), **G** (`G-kesimpulan-saran.md`), dan **I**
  (`I-lampiran.md`) sudah siap di `docs/proposal/`.
- Bagian **D** (`D-rancangan-teknis.md`) sedang diselaraskan oleh Bryant (PR #114);
  bagian **C** (Solusi yang Ditawarkan) dan **H** (Daftar Pustaka IEEE) dirakit
  bersama Habibi sesuai kerangka `docs/20`.
