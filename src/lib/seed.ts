import type { Db, Person, Task, TaskEvent } from './types';
import { toDateOnly } from './date';

function day(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString();
}

function dateOnly(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return toDateOnly(d);
}

const people: Person[] = [
  { id: 'p_dinda', name: 'Dinda Pratiwi', email: 'dinda@studio.test', managerId: null, role: 'pm', active: true },
  { id: 'p_rani', name: 'Rani Kusuma', email: 'rani@studio.test', managerId: 'p_dinda', role: 'member', active: true },
  { id: 'p_bagas', name: 'Bagas Nugroho', email: 'bagas@studio.test', managerId: 'p_dinda', role: 'member', active: true },
  { id: 'p_sinta', name: 'Sinta Maharani', email: 'sinta@studio.test', managerId: 'p_dinda', role: 'member', active: true },
];

const TRANSCRIPT_1 = `Rapat mingguan klien Nusa Retail.

Dinda: Kita review hasil sprint ya. Rani, copy landing page versi baru sudah masuk belum?
Rani: Sudah, tapi klien minta nada yang lebih santai. Saya kirim revisi copy paling lambat Jumat.
Dinda: Oke. Bagas, aset foto produk bagaimana?
Bagas: Baru 40 persen. Saya siapkan sisanya minggu depan, tapi butuh konfirmasi jadwal shooting dulu.
Dinda: Sinta, tolong konfirmasi jadwal shooting ke vendor besok ya.
Sinta: Siap, besok saya konfirmasi. Sekalian saya susun brief konten Instagram, tenggatnya Kamis.
Dinda: Rani, invoice klien Nusa tolong di-update sebelum akhir bulan. Ini berulang tiap bulan, jangan sampai telat lagi.
Rani: Baik, saya update.
Dinda: Terakhir, Bagas tolong rapikan dokumentasi handover sprint 13, sudah lewat dua minggu.
Bagas: Saya kerjakan segera.`;

const TRANSCRIPT_2 = `Kickoff landing page Kopi Tepi Sungai.

Dinda: Kita mulai dari ruang lingkup. Sinta, kamu susun struktur konten halaman utama, tenggat Jumat.
Sinta: Baik, saya susun struktur konten dan copy awal.
Dinda: Rani, kamu yang pegang riset kompetitor. Bandingkan lima kedai kopi lokal, selesai minggu depan.
Rani: Siap, saya kumpulkan minggu depan.
Dinda: Bagas, siapkan komponen hero dan galeri, tapi tunggu struktur konten dari Sinta dulu.
Bagas: Oke, saya tunggu. Kalau strukturnya Jumat, komponen bisa saya mulai Senin.
Dinda: Dan tolong semua, kirim laporan progres tiap Rabu sore.`;

function baseTask(t: Partial<Task> & Pick<Task, 'id' | 'title' | 'ownerId' | 'ownerName'>): Task {
  return {
    meetingId: 'm_01',
    dueDate: null,
    priority: 2,
    quote: '',
    confidence: 0.8,
    status: 'assigned',
    recurring: false,
    evidence: null,
    reminderCount: 0,
    lastNudgeAt: null,
    escalatedAt: null,
    createdAt: day(-7),
    updatedAt: day(-7),
    ...t,
  };
}

const tasks: Task[] = [
  baseTask({
    id: 't_01',
    title: 'Kirim revisi copy landing page',
    ownerId: 'p_rani',
    ownerName: 'Rani Kusuma',
    dueDate: dateOnly(-3),
    priority: 3,
    quote: 'Saya kirim revisi copy paling lambat Jumat.',
    status: 'nudged',
    reminderCount: 1,
    lastNudgeAt: day(-2),
    updatedAt: day(-2),
  }),
  baseTask({
    id: 't_02',
    title: 'Siapkan sisa aset foto produk',
    ownerId: 'p_bagas',
    ownerName: 'Bagas Nugroho',
    dueDate: dateOnly(-1),
    quote: 'Saya siapkan sisanya minggu depan, tapi butuh konfirmasi jadwal shooting dulu.',
  }),
  baseTask({
    id: 't_03',
    title: 'Konfirmasi jadwal shooting ke vendor',
    ownerId: 'p_sinta',
    ownerName: 'Sinta Maharani',
    dueDate: dateOnly(1),
    priority: 3,
    quote: 'Sinta, tolong konfirmasi jadwal shooting ke vendor besok ya.',
  }),
  baseTask({
    id: 't_04',
    title: 'Update invoice klien Nusa',
    ownerId: 'p_rani',
    ownerName: 'Rani Kusuma',
    dueDate: dateOnly(3),
    quote: 'Rani, invoice klien Nusa tolong di-update sebelum akhir bulan.',
    recurring: true,
  }),
  baseTask({
    id: 't_05',
    title: 'Rapikan dokumentasi handover sprint 13',
    ownerId: 'p_bagas',
    ownerName: 'Bagas Nugroho',
    dueDate: dateOnly(-5),
    priority: 3,
    quote: 'Bagas tolong rapikan dokumentasi handover sprint 13, sudah lewat dua minggu.',
    status: 'escalated',
    reminderCount: 2,
    lastNudgeAt: day(-4),
    escalatedAt: day(-1),
    updatedAt: day(-1),
  }),
  baseTask({
    id: 't_06',
    title: 'Susun brief konten Instagram',
    ownerId: 'p_sinta',
    ownerName: 'Sinta Maharani',
    meetingId: 'm_02',
    dueDate: dateOnly(2),
    quote: 'Sekalian saya susun brief konten Instagram, tenggatnya Kamis.',
  }),
  baseTask({
    id: 't_07',
    title: 'Riset lima kompetitor kedai kopi lokal',
    ownerId: 'p_rani',
    ownerName: 'Rani Kusuma',
    meetingId: 'm_02',
    dueDate: dateOnly(2),
    quote: 'Bandingkan lima kedai kopi lokal, selesai minggu depan.',
  }),
  baseTask({
    id: 't_08',
    title: 'Kirim laporan mingguan klien',
    ownerId: 'p_rani',
    ownerName: 'Rani Kusuma',
    dueDate: dateOnly(-1),
    quote: 'Kirim laporan mingguan tiap Jumat.',
    status: 'done',
    evidence: 'https://notion.test/laporan-nusa-minggu-14',
    updatedAt: day(-1),
  }),
  baseTask({
    id: 't_09',
    title: 'Siapkan komponen hero dan galeri',
    ownerId: 'p_bagas',
    ownerName: 'Bagas Nugroho',
    meetingId: 'm_02',
    dueDate: dateOnly(6),
    quote: 'siapkan komponen hero dan galeri, tapi tunggu struktur konten dari Sinta dulu.',
    priority: 1,
  }),
];

const events: TaskEvent[] = tasks.flatMap((t) => {
  const rows: TaskEvent[] = [
    { id: `e_${t.id}_1`, taskId: t.id, type: 'created', actor: 'louis', note: 'Diusulkan dari transkrip rapat', at: t.createdAt },
    { id: `e_${t.id}_2`, taskId: t.id, type: 'approved', actor: 'Dinda Pratiwi', note: 'Disetujui di gerbang review', at: t.createdAt },
  ];
  if (t.lastNudgeAt) {
    rows.push({
      id: `e_${t.id}_3`,
      taskId: t.id,
      type: 'nudged',
      actor: 'Dinda Pratiwi',
      note: 'Pengingat disetujui dan dikirim',
      at: t.lastNudgeAt,
    });
  }
  if (t.escalatedAt) {
    rows.push({
      id: `e_${t.id}_4`,
      taskId: t.id,
      type: 'escalated',
      actor: 'Dinda Pratiwi',
      note: 'Eskalasi ke atasan disetujui',
      at: t.escalatedAt,
    });
  }
  if (t.status === 'done') {
    rows.push({
      id: `e_${t.id}_5`,
      taskId: t.id,
      type: 'closed',
      actor: t.ownerName,
      note: 'Ditutup pemilik dengan bukti',
      at: t.updatedAt,
    });
  }
  return rows;
});

export function defaultSeed(): Db {
  return {
    workspaces: [{ id: 'w_demo', name: 'Studio Demo', createdAt: day(-30) }],
    people,
    meetings: [
      {
        id: 'm_01',
        title: 'Weekly klien Nusa Retail',
        date: dateOnly(-7),
        transcript: TRANSCRIPT_1,
        status: 'approved',
        trace: [],
        createdAt: day(-7),
      },
      {
        id: 'm_02',
        title: 'Kickoff landing page Kopi Tepi Sungai',
        date: dateOnly(-2),
        transcript: TRANSCRIPT_2,
        status: 'approved',
        trace: [],
        createdAt: day(-2),
      },
      {
        id: 'm_03',
        title: 'Retro sprint 14',
        date: dateOnly(0),
        transcript: `Retro sprint 14.

Dinda: Apa yang perlu diperbaiki minggu ini?
Sinta: Handover antar anggota masih bolong. Tolong semua tulis catatan serah terima sebelum cuti.
Rani: Saya usul kita hentikan rapat harian dan ganti dengan update tertulis, mulai Senin.
Bagas: Saya akan rapikan template laporan progres supaya konsisten, paling lambat Rabu.
Dinda: Oke, kita coba dua minggu. Sinta, tolong pantau hasilnya dan laporkan di retro berikutnya.`,
        status: 'drafted',
        trace: [],
        createdAt: day(0),
      },
    ],
    tasks,
    events,
    approvals: [
      {
        id: 'a_01',
        kind: 'escalate',
        taskId: 't_01',
        proposedDueDate: null,
        to: 'dinda@studio.test',
        subject: 'Eskalasi: Kirim revisi copy landing page',
        body:
          'Halo Dinda,\n\nTugas "Kirim revisi copy landing page" untuk Rani Kusuma sudah lewat tenggat 3 hari dan sudah diingatkan sekali tanpa kabar.\n\nLouis mengusulkan eskalasi. Setujui atau ubah dulu sebelum dikirim.\n\n— Louis',
        status: 'pending',
        createdAt: day(-1),
        decidedAt: null,
      },
    ],
  };
}
