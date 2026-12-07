import { Card, SectionTitle } from '@/components/ui';
import { getDb } from '@/lib/db';
import { fmtDateTime } from '@/lib/format';
import type { TaskEvent } from '@/lib/types';

export const dynamic = 'force-dynamic';

const LABEL: Record<TaskEvent['type'], string> = {
  created: 'Diusulkan',
  approved: 'Disetujui',
  nudged: 'Diingatkan',
  escalation_proposed: 'Usul eskalasi',
  nudge_proposed: 'Usul pengingat',
  escalated: 'Dieskalasi',
  blocked: 'Terhambat',
  extension_requested: 'Minta perpanjangan',
  closed: 'Ditutup',
  dropped: 'Dibuang',
};

export default async function AuditPage() {
  const db = await getDb();
  const titleById = new Map(db.tasks.map((task) => [task.id, task.title]));
  const events = [...db.events].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 80);

  return (
    <div className="space-y-6">
      <header className="max-w-2xl">
        <p className="text-xs uppercase tracking-[0.18em] text-muted">Audit</p>
        <h1 className="mt-2 font-serif text-3xl leading-tight">Setiap langkah punya jejak</h1>
        <p className="mt-3 text-sm text-muted">
          Siapa yang memutuskan, kapan, dan dengan alasan apa. Louis tercatat sebagai aktor
          tersendiri, jadi perilakunya bisa dipertanggungjawabkan.
        </p>
      </header>

      <Card>
        <SectionTitle title={`${events.length} kejadian terakhir`} />
        <ol className="divide-y divide-line">
          {events.map((event) => (
            <li key={event.id} className="px-5 py-3">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-accent">
                  {LABEL[event.type]}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm">
                  {titleById.get(event.taskId) ?? event.taskId}
                </span>
                <span className="text-xs text-muted">{fmtDateTime(event.at)}</span>
              </div>
              <p className="mt-1 text-xs text-muted">
                {event.actor} — {event.note}
              </p>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
