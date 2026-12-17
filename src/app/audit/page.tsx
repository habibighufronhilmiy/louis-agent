import Link from 'next/link';
import { PageTitle, Section, SectionHead, cx } from '@/components/ui';
import { getDb } from '@/lib/db';
import { fmtDateTime } from '@/lib/format';
import type { TaskEventType } from '@/lib/types';

export const dynamic = 'force-dynamic';

const TYPE_LABEL: Record<TaskEventType, string> = {
  created: 'dibuat',
  approved: 'disetujui',
  edited: 'diedit',
  nudged: 'diingatkan',
  nudge_proposed: 'usul pengingat',
  escalation_proposed: 'usul eskalasi',
  escalated: 'dieskalasi',
  send_failed: 'gagal kirim',
  blocked: 'terhambat',
  extension_proposed: 'usul perpanjangan',
  extension_requested: 'minta perpanjangan',
  extension_approved: 'perpanjangan disetujui',
  closed: 'selesai',
  dropped: 'dibuang',
};

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type } = await searchParams;
  const db = await getDb();
  const titleById = new Map(db.tasks.map((task) => [task.id, task.title]));
  const counts = new Map<string, number>();
  for (const event of db.events) {
    counts.set(event.type, (counts.get(event.type) ?? 0) + 1);
  }
  const types = [...counts.keys()].sort();
  const activeType = type && counts.has(type as TaskEventType) ? type : '';
  const events = [...db.events]
    .filter((event) => !activeType || event.type === activeType)
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 80);

  return (
    <div>
      <PageTitle meta="Setiap keputusan tercatat dengan aktor dan alasannya. Louis muncul sebagai aktor tersendiri, jadi perilakunya bisa dipertanggungjawabkan.">
        Audit
      </PageTitle>

      <nav aria-label="Filter kejadian" className="mt-8 flex flex-wrap gap-x-4 gap-y-1 border-b border-line">
        <Link
          href="/audit"
          className={cx(
            '-mb-px border-b-2 pb-2 text-[13px] transition-colors',
            !activeType ? 'border-brand text-ink' : 'border-transparent text-muted hover:text-ink'
          )}
        >
          Semua ({db.events.length})
        </Link>
        {types.map((eventType) => (
          <Link
            key={eventType}
            href={`/audit?type=${eventType}`}
            className={cx(
              '-mb-px border-b-2 pb-2 text-[13px] transition-colors',
              activeType === eventType
                ? 'border-brand text-ink'
                : 'border-transparent text-muted hover:text-ink'
            )}
          >
            {TYPE_LABEL[eventType as TaskEventType] ?? eventType} ({counts.get(eventType)})
          </Link>
        ))}
      </nav>

      <Section className="border-t-0">
        <SectionHead
          title={`${events.length} kejadian terakhir`}
          hint={activeType ? `filter: ${TYPE_LABEL[activeType as TaskEventType] ?? activeType}` : undefined}
        />
        <ol>
          {events.map((event) => (
            <li
              key={event.id}
              className="grid gap-x-4 gap-y-1 border-t border-line/70 py-3 sm:grid-cols-[104px_150px_1fr]"
            >
              <span className="font-mono text-[12px] text-muted tnum">
                {fmtDateTime(event.at)}
              </span>
              <span
                className={
                  event.actor === 'louis'
                    ? 'text-[13px] font-medium text-flag'
                    : 'text-[13px] font-medium'
                }
              >
                {event.actor}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[15px]">
                  {titleById.get(event.taskId) ?? event.taskId}
                </p>
                <p className="mt-0.5 text-[13px] text-muted">{event.note}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>
    </div>
  );
}
