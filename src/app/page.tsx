import Link from 'next/link';
import { Card, Chip, Empty, SectionTitle, Stat } from '@/components/ui';
import { byDue, isOpen, isOverdue } from '@/features/tasks/view';
import { getDb } from '@/lib/db';
import { fmtDate, STATUS_LABEL } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const db = await getDb();
  const now = new Date();

  const open = db.tasks.filter(isOpen).sort(byDue);
  const overdue = open.filter((t) => isOverdue(t, now));
  const pending = db.approvals.filter((a) => a.status === 'pending');
  const done = db.tasks.filter((t) => t.status === 'done');
  const closure = Math.round((done.length / Math.max(1, done.length + open.length)) * 100);
  const attention = [...overdue, ...open.filter((t) => !isOverdue(t, now))].slice(0, 6);

  return (
    <div className="space-y-8">
      <header className="max-w-2xl">
        <p className="text-xs uppercase tracking-[0.18em] text-muted">Dasbor</p>
        <h1 className="mt-2 font-serif text-3xl leading-tight">Tindak lanjut yang belum selesai</h1>
        <p className="mt-3 text-sm text-muted">
          Louis mengusulkan tugas dari transkrip, menagih sesuai aturan, dan berhenti di gerbang
          persetujuan. Tidak ada pesan yang terkirim tanpa kamu setujui.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Tugas terbuka" value={String(open.length)} hint={`${overdue.length} lewat tenggat`} />
        <Stat label="Menunggu persetujuan" value={String(pending.length)} hint="Gerbang kedua" />
        <Stat label="Selesai" value={String(done.length)} hint="Ditutup pemilik dengan bukti" />
        <Stat label="Tingkat penyelesaian" value={`${closure}%`} hint="Selesai dibanding total" />
      </div>

      <Card>
        <SectionTitle
          title="Perlu perhatian"
          hint="Diurutkan dari tenggat paling dekat"
          action={
            <Link href="/tasks" className="text-xs font-medium text-accent hover:underline">
              Semua tugas
            </Link>
          }
        />
        {attention.length === 0 ? (
          <Empty>Tidak ada tugas terbuka. Mulai dari rapat baru.</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {attention.map((task) => (
              <li key={task.id} className="flex flex-wrap items-start gap-3 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{task.title}</p>
                  <p className="mt-1 text-xs text-muted">
                    {task.ownerName} · tenggat {fmtDate(task.dueDate)}
                    {task.recurring ? ' · berulang' : ''}
                  </p>
                </div>
                <Chip tone={isOverdue(task, now) ? 'warn' : 'neutral'}>
                  {STATUS_LABEL[task.status]}
                </Chip>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <SectionTitle
          title="Rapat"
          hint="Transkrip masuk, Louis mengusulkan tindak lanjut"
          action={
            <Link href="/meetings/new" className="text-xs font-medium text-accent hover:underline">
              Rapat baru
            </Link>
          }
        />
        <ul className="divide-y divide-line">
          {db.meetings.slice(0, 5).map((meeting) => (
            <li key={meeting.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
              <div className="min-w-0 flex-1">
                <Link
                  href={`/meetings/${meeting.id}`}
                  className="text-sm font-medium hover:text-accent"
                >
                  {meeting.title}
                </Link>
                <p className="mt-1 text-xs text-muted">{fmtDate(meeting.date)}</p>
              </div>
              <Chip tone={meeting.status === 'approved' ? 'accent' : 'neutral'}>
                {meeting.status === 'drafted'
                  ? 'Belum diekstrak'
                  : meeting.status === 'extracted'
                    ? 'Menunggu review'
                    : 'Disetujui'}
              </Chip>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
