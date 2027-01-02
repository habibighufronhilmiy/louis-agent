import Link from 'next/link';
import { Empty, PageTitle, Section, SectionHead, cx } from '@/components/ui';
import {
  auditFilterTabs,
  eventTypeLabel,
  filterAuditEvents,
  parseAuditTypeFilter,
} from '@/features/audit/view';
import { getDb } from '@/lib/db';
import { fmtDateTime } from '@/lib/format';
import { requirePagePm } from '@/lib/guards';
import { DEFAULT_WORKSPACE_ID } from '@/lib/tenancy';

export const dynamic = 'force-dynamic';

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type: rawType } = await searchParams;
  const activeType = parseAuditTypeFilter(rawType);
  const session = await requirePagePm('/audit');
  const db = await getDb(session.workspaceId ?? DEFAULT_WORKSPACE_ID);
  const titleById = new Map(db.tasks.map((task) => [task.id, task.title]));
  const events = filterAuditEvents(db.events, activeType, 80);
  const tabs = auditFilterTabs(db.events, activeType);

  return (
    <div>
      <PageTitle meta="Setiap keputusan tercatat dengan aktor dan alasannya. Louis muncul sebagai aktor tersendiri, jadi perilakunya bisa dipertanggungjawabkan.">
        Audit
      </PageTitle>

      <nav
        aria-label="Filter tipe kejadian"
        className="mt-8 flex flex-wrap gap-x-4 gap-y-1 border-b border-line"
      >
        {tabs.map((tab) => {
          const isActive = activeType === tab.key;
          const href = tab.key === 'all' ? '/audit' : `/audit?type=${tab.key}`;
          return (
            <Link
              key={tab.key}
              href={href}
              aria-current={isActive ? 'page' : undefined}
              className={cx(
                '-mb-px inline-flex min-h-11 items-center gap-1.5 border-b-2 text-[13px] transition-colors',
                isActive
                  ? 'border-brand font-medium text-ink'
                  : 'border-transparent text-muted hover:text-ink'
              )}
            >
              <span>{tab.label}</span>
              <span className="font-mono text-[11px] text-muted tnum">{tab.count}</span>
            </Link>
          );
        })}
      </nav>

      <Section className="border-t-0">
        <SectionHead
          title={`${events.length} kejadian terakhir`}
          hint={activeType === 'all' ? 'semua tipe' : `filter: ${eventTypeLabel(activeType)}`}
          action={
            activeType !== 'all' ? (
              <Link href="/audit" className="text-[13px] text-brand hover:underline">
                Tampilkan semua
              </Link>
            ) : undefined
          }
        />
        {events.length === 0 ? (
          <Empty>Belum ada kejadian untuk tipe ini.</Empty>
        ) : (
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
                  <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[15px]">
                    <span className="truncate">{titleById.get(event.taskId) ?? event.taskId}</span>
                    <span className="font-mono text-[11px] text-muted">
                      {eventTypeLabel(event.type)}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[13px] text-muted">{event.note}</p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </Section>
    </div>
  );
}
