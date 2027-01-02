import Link from 'next/link';
import { Empty, Initials, PageTitle, Section, SectionHead, StatusText, cx } from '@/components/ui';
import { byDue, dueInfo, isOpen, isOverdue, statusWord } from '@/features/tasks/view';
import { getDb } from '@/lib/db';
import { requirePagePm } from '@/lib/guards';
import { DEFAULT_WORKSPACE_ID } from '@/lib/tenancy';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const session = await requirePagePm('/');
  const db = await getDb(session.workspaceId ?? DEFAULT_WORKSPACE_ID);
  const now = new Date();

  const open = db.tasks.filter(isOpen).sort(byDue);
  const overdue = open.filter((t) => isOverdue(t, now));
  const pending = db.approvals.filter((a) => a.status === 'pending');
  const drafts = db.tasks.filter((t) => t.status === 'draft');
  const done = db.tasks.filter((t) => t.status === 'done');

  const oldestDraft = db.meetings.find((m) => m.status === 'extracted');
  const nextDraft = drafts[0]?.meetingId ?? oldestDraft?.id;

  const headline =
    pending.length > 0 && drafts.length > 0
      ? `${pending.length} pesan dan ${drafts.length} usulan menunggu keputusanmu.`
      : pending.length > 0
        ? `${pending.length} pesan menunggu persetujuanmu.`
        : drafts.length > 0
          ? `${drafts.length} usulan menunggu review.`
          : 'Semua tindak lanjut berjalan.';

  const steps = [
    {
      count: drafts.length,
      label: 'usulan',
      href: nextDraft ? `/meetings/${nextDraft}` : '/meetings/new',
      active: false,
    },
    { count: open.length, label: 'ditagih', href: '/tasks', active: false },
    {
      count: pending.length,
      label: 'menunggu kamu',
      href: '/approvals',
      active: pending.length > 0,
    },
    { count: done.length, label: 'selesai', href: '/tasks?status=done', active: false },
  ];

  const attention = [...overdue, ...open.filter((t) => !isOverdue(t, now))].slice(0, 6);

  return (
    <div>
      <PageTitle
        meta={
          overdue.length > 0
            ? `${overdue.length} tugas lewat tenggat. Tidak ada yang terkirim sebelum kamu setujui.`
            : 'Tidak ada yang terkirim sebelum kamu setujui.'
        }
      >
        {headline}
      </PageTitle>

      <nav
        aria-label="Ringkasan alur tindak lanjut"
        className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-line pt-5 sm:grid-cols-4"
      >
        {steps.map((step) => (
          <Link key={step.label} href={step.href} className="group inline-block min-h-11 py-1">
            <span
              className={cx(
                'block font-mono text-2xl tnum transition-colors',
                step.active ? 'text-flag' : 'text-ink group-hover:text-brand'
              )}
            >
              {step.count}
            </span>
            <span
              className={cx(
                'mt-1 block text-[13px]',
                step.active ? 'text-flag' : 'text-muted'
              )}
            >
              {step.label}
            </span>
          </Link>
        ))}
      </nav>

      <Section className="mt-10">
        <SectionHead
          title="Perlu perhatian"
          hint="urut dari tenggat terdekat"
          action={
            <Link href="/tasks" className="hidden text-[13px] font-medium text-brand hover:underline sm:inline">
              Semua tugas
            </Link>
          }
        />
        {attention.length === 0 ? (
          <Empty>Tidak ada tugas terbuka. Mulai dari rapat baru.</Empty>
        ) : (
          <ul>
            {attention.map((task) => {
              const due = dueInfo(task, now);
              return (
                <li
                  key={task.id}
                  className="flex items-center gap-3 border-t border-line/70 py-3.5"
                >
                  <Initials name={task.ownerName} />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-[15px] font-medium sm:truncate">
                      <Link
                        href={`/tasks/${task.id}`}
                        className="transition-colors hover:text-brand"
                      >
                        {task.title}
                      </Link>
                    </p>
                    <p className="mt-0.5 text-[13px] text-muted">
                      {task.ownerName}, {statusWord(task)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <StatusText tone={due.tone}>{due.label}</StatusText>
                    {due.date ? (
                      <span className="mt-0.5 block font-mono text-[12px] text-muted tnum">
                        {due.date}
                      </span>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <Section className="mt-10">
        <SectionHead
          title="Rapat"
          hint="transkrip masuk, Louis mengusulkan tindak lanjut"
        />
        <ul>
          {db.meetings.slice(0, 5).map((meeting) => (
            <li key={meeting.id} className="border-t border-line/70">
              <Link
                href={`/meetings/${meeting.id}`}
                className="flex items-baseline gap-3 py-3.5 transition-colors hover:text-brand"
              >
                <span className="min-w-0 flex-1 truncate text-[15px] font-medium">
                  {meeting.title}
                </span>
                <span className="shrink-0 font-mono text-[12px] text-muted tnum">
                  {new Date(`${meeting.date}T12:00:00`).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'short',
                  })}
                </span>
                <span className="w-28 shrink-0 text-right text-[13px] text-muted">
                  {meeting.status === 'drafted'
                    ? 'belum diekstrak'
                    : meeting.status === 'extracted'
                      ? 'menunggu review'
                      : 'disetujui'}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
