import { PageTitle, Section, SectionHead } from '@/components/ui';
import { getDb } from '@/lib/db';
import { fmtDateTime } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function AuditPage() {
  const db = await getDb();
  const titleById = new Map(db.tasks.map((task) => [task.id, task.title]));
  const events = [...db.events].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 80);

  return (
    <div>
      <PageTitle meta="Setiap keputusan tercatat dengan aktor dan alasannya. Louis muncul sebagai aktor tersendiri, jadi perilakunya bisa dipertanggungjawabkan.">
        Audit
      </PageTitle>

      <Section className="mt-8">
        <SectionHead title={`${events.length} kejadian terakhir`} />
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
