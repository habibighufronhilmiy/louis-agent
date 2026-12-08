import { decideApprovalAction, runChaseAction } from '@/app/actions';
import { SubmitButton } from '@/components/submit-button';
import { Card, Chip, Empty, SectionTitle } from '@/components/ui';
import { approvalNotice } from '@/features/approvals/notice';
import { isLowConfidence } from '@/features/meetings/gate1';
import { getDb } from '@/lib/db';
import { env } from '@/lib/env';
import { fmtDate, fmtDateTime, STATUS_LABEL } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function ApprovalsPage({
  searchParams,
}: {
  searchParams: Promise<{
    sent?: string;
    queued?: string;
    failed?: string;
    reason?: string;
    rejected?: string;
    stale?: string;
    done?: string;
    chase?: string;
  }>;
}) {
  const params = await searchParams;
  const db = await getDb();
  const pending = db.approvals.filter((a) => a.status === 'pending');
  const decided = db.approvals
    .filter((a) => a.status !== 'pending')
    .sort((a, b) => (b.decidedAt ?? '').localeCompare(a.decidedAt ?? ''))
    .slice(0, 5);

  const taskById = new Map(db.tasks.map((task) => [task.id, task]));
  const notice = approvalNotice(params);

  return (
    <div className="space-y-6">
      <header className="max-w-2xl">
        <p className="text-xs uppercase tracking-[0.18em] text-muted">Persetujuan</p>
        <h1 className="mt-2 font-serif text-3xl leading-tight">Gerbang 2 — sebelum Louis menghubungi siapa pun</h1>
        <p className="mt-3 text-sm text-muted">
          Pengingat dan eskalasi disusun Louis, lalu berhenti di sini. Kamu bisa mengubah isi pesan,
          menyetujui, atau menolak.
        </p>
      </header>

      {notice ? (
        <p
          role="status"
          className={
            notice.tone === 'error'
              ? 'rounded-lg border border-warn/25 bg-warn-soft px-4 py-3 text-sm text-warn'
              : notice.tone === 'warn'
                ? 'rounded-lg border border-line bg-paper px-4 py-3 text-sm text-muted'
                : 'rounded-lg border border-accent/25 bg-accent-soft px-4 py-3 text-sm text-accent'
          }
        >
          {notice.message}
        </p>
      ) : null}

      {params.chase !== undefined ? (
        <p className="rounded-lg border border-line bg-surface px-4 py-3 text-sm text-muted">
          Penjadwal dijalankan: {params.chase} usulan baru.
        </p>
      ) : null}

      {!env.resendKey ? (
        <p className="rounded-lg border border-line bg-surface px-4 py-3 text-xs text-muted">
          Mode demo: email belum dikonfigurasi. Persetujuan tetap tercatat di audit dan inbox, jadi
          alur bisa didemokan tanpa kunci layanan email.
        </p>
      ) : null}

      <Card>
        <SectionTitle
          title={`${pending.length} menunggu keputusan`}
          hint="Tidak ada yang terkirim sebelum kamu menekan setujui"
          action={
            <form action={runChaseAction} className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 text-[11px] text-muted">
                <input type="checkbox" name="force" value="on" className="size-3.5" />
                Abaikan jam kerja
              </label>
              <SubmitButton
                label="Jalankan penjadwal"
                pendingLabel="Memeriksa…"
                className="rounded-md border border-line bg-paper px-3 py-1.5 text-xs font-medium hover:border-accent/40 hover:text-accent"
              />
            </form>
          }
        />
        {pending.length === 0 ? (
          <Empty>Tidak ada usulan. Louis hanya menagih saat aturan terpenuhi.</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {pending.map((approval) => {
              const task = taskById.get(approval.taskId);
              return (
                <li key={approval.id} className="px-5 py-5">
                  <form action={decideApprovalAction} className="space-y-3">
                    <input type="hidden" name="approvalId" value={approval.id} />
                    <div className="flex flex-wrap items-center gap-2">
                      <Chip tone={approval.kind === 'escalate' ? 'warn' : 'accent'}>
                        {approval.kind === 'escalate' ? 'Usul eskalasi' : 'Usul pengingat'}
                      </Chip>
                      {task ? <Chip>{STATUS_LABEL[task.status]}</Chip> : null}
                      <span className="text-xs text-muted">ke {approval.to}</span>
                    </div>

                    {task ? (
                      <div className="space-y-1.5">
                        <p className="text-sm font-medium">{task.title}</p>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                          <span>{task.ownerName || 'Belum ada pemilik'}</span>
                          <span aria-hidden="true">·</span>
                          <span>{task.dueDate ? `tenggat ${fmtDate(task.dueDate)}` : 'tanpa tenggat'}</span>
                          {isLowConfidence(task) ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-warn">
                                keyakinan {Math.round(task.confidence * 100)}%
                              </span>
                            </>
                          ) : null}
                        </div>
                        {task.quote ? (
                          <blockquote className="border-l-2 border-line pl-3 text-xs leading-relaxed text-muted">
                            “{task.quote}”
                          </blockquote>
                        ) : null}
                      </div>
                    ) : null}

                    <label className="block text-xs">
                      <span className="mb-1 block uppercase tracking-wider text-muted">Subjek</span>
                      <input
                        name="subject"
                        defaultValue={approval.subject}
                        className="w-full rounded-md border border-line bg-paper px-2 py-1.5 text-sm"
                      />
                    </label>

                    <label className="block text-xs">
                      <span className="mb-1 block uppercase tracking-wider text-muted">Isi pesan</span>
                      <textarea
                        name="body"
                        rows={7}
                        defaultValue={approval.body}
                        className="w-full rounded-md border border-line bg-paper px-2 py-1.5 font-mono text-[12px] leading-relaxed"
                      />
                    </label>

                    <div className="flex flex-wrap gap-2">
                      <SubmitButton
                        name="decision"
                        value="approve"
                        label="Setujui & kirim"
                        pendingLabel="Mengirim…"
                        className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
                      />
                      <SubmitButton
                        name="decision"
                        value="reject"
                        label="Tolak"
                        pendingLabel="Menyimpan…"
                        className="rounded-md border border-line bg-paper px-3 py-1.5 text-sm font-medium text-muted hover:text-warn"
                      />
                    </div>
                  </form>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {decided.length > 0 ? (
        <Card>
          <SectionTitle title="Keputusan terakhir" />
          <ul className="divide-y divide-line">
            {decided.map((approval) => {
              const task = taskById.get(approval.taskId);
              return (
                <li key={approval.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                  <span className="min-w-0 flex-1 truncate text-muted">
                    {task?.title ?? approval.taskId}
                  </span>
                  <span className="text-xs text-muted">{fmtDateTime(approval.decidedAt)}</span>
                  <Chip tone={approval.status === 'approved' ? 'accent' : 'neutral'}>
                    {approval.status === 'approved' ? 'Disetujui' : 'Ditolak'}
                  </Chip>
                </li>
              );
            })}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}
