# CLAUDE.md

Repositori ini mengikuti `AGENTS.md`. Pengingat singkat:

- Baca `docs/00 Handover.md` lebih dulu, lalu `docs/13 Implementation Plan.md`.
- Jangan commit/push/merge/deploy tanpa persetujuan eksplisit dari Habibi.
- Jangan force-push atau menulis ulang riwayat.
- Tanya sebelum membuat atau menghapus branch.
- Semua commit berbantuan AI memakai trailer `Co-Authored-By`.
- TypeScript strict, semua data lewat `src/lib/db.ts`, semua model lewat
  `src/lib/ai/router.ts`, tanggal lokal lewat `src/lib/date.ts`.
- Jalankan `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`
  sebelum push.
