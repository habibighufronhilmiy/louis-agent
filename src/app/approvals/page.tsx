import { decideApprovalAction, runChaseAction } from '@/app/actions';
import { PmOnlyNotice } from '@/components/pm-only-notice';
import { SubmitButton } from '@/components/submit-button';
import {
  Empty,
  PageTitle,
  Section,
  SectionHead,
  StatusText,
  btnPrimary,
  btnSecondary,
  cx,
} from '@/components/ui';
import { approvalNotice } from '@/features/approvals/notice';
import { isLowConfidence } from '@/features/meetings/gate1';
import { getDb } from '@/lib/db';
import { env } from '@/lib/env';
import { fmtDate, fmtDateTime } from '@/lib/format';
import { requirePagePm } from '@/lib/guards';
import { DEFAULT_WORKSPACE_ID } from '@/lib/tenancy';

export const dynamic = 'force-dynamic';

export default async function ApprovalsPage({
  searchParams,
}: {
  searchParams: Promise<{
    err?: string;
    sent?: string;
    queued?: string;
    failed?: string;
    reason?: string;
    rejected?: string;
    stale?: string;
    updated?: string;
    invalid?: string;
    done?: string;
    chase?: string;
  }>;
}) {
  const params = await searchParams;
  const session = await requirePagePm('/approvals');
  const db = await getDb(session.workspaceId ?? DEFAULT_WORKSPACE_ID);
  const canWrite = true;
  const pending = db.approvals.filter((a) => a.status === 'pending');
  const decided = db.approvals
    .filter((a) => a.status !== 'pending')
    .sort((a, b) => (b.decidedAt ?? '').localeCompare(a.decidedAt ?? ''))
    .slice(0, 5);

  const taskById = new Map(db.tasks.map((task) => [task.id, task]));
  const notice = approvalNotice(params);

  return (
    <div>
      <PageTitle meta="Louis menyusun usulan, kamu yang memutuskan. Tidak ada pesan keluar tanpa persetujuan.">
        Persetujuan
      </PageTitle>

      {notice ? (
        <p
          role={notice.tone === 'error' ? 'alert' : 'status'}
          className={cx(
            'mt-6 px-4 py-3 text-sm',
            notice.tone === 'error'
              ? 'rounded-md border border-danger/30 bg-flagsoft text-danger'
              : notice.tone === 'warn'
                ? 'border-l-2 border-line bg-surface text-muted'
                : 'border-l-2 border-brand bg-surface'
          )}
        >
          {notice.message}
        </p>
      ) : null}

      {params.chase !== undefined ? (
        <p className="mt-6 border-l-2 border-line bg-surface px-4 py-3 text-sm text-muted">
          Penjadwal dijalankan, {params.chase} usulan baru.
        </p>
      ) : null}

      {!env.brevoKey ? (
        <p className="mt-6 text-[13px] text-muted">
          Mode demo: email belum dikonfigurasi. Persetujuan tetap tercatat di audit dan inbox, jadi
          alur bisa dinilai tanpa kunci layanan email.
        </p>
      ) : null}

      <Section className="mt-8">
        <SectionHead
          title={`${pending.length} menunggu keputusan`}
          action={
            canWrite ? (
              <form action={runChaseAction} className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 text-[13px] text-muted">
                  <input type="checkbox" name="force" value="on" className="size-3.5" />
                  Abaikan jam kerja
                </label>
                <SubmitButton
                  label="Jalankan penjadwal"
                  pendingLabel="Memeriksa..."
                  className={btnSecondary}
                />
              </form>
            ) : undefined
          }
        />

        {!canWrite ? (
          <PmOnlyNotice
            action="menjalankan penjadwal dan memutuskan persetujuan"
            next="/approvals"
          />
        ) : null}

        {pending.length === 0 ? (
          <Empty>Tidak ada usulan. Louis hanya menagih saat aturan terpenuhi.</Empty>
        ) : (
          <ul>
            {pending.map((approval) => {
              const task = taskById.get(approval.taskId);
              const extension = approval.kind === 'extension';
              return (
                <li key={approval.id} className="border-t border-line py-5">
                  <div className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[13px]">
                    <StatusText
                      tone={
                        extension ? 'today' : approval.kind === 'escalate' ? 'danger' : 'flag'
                      }
                    >
                      {extension
                        ? 'permintaan perpanjangan'
                        : approval.kind === 'escalate'
                          ? 'usul eskalasi'
                          : 'usul pengingat'}
                    </StatusText>
                    {task ? <span className="font-medium">{task.title}</span> : null}
                    <span className="ml-auto font-mono text-[12px] text-muted tnum">
                      {fmtDateTime(approval.createdAt)}
                    </span>
                  </div>

                  {task ? (
                    <div className="mb-3 space-y-1.5">
                      <p className="text-[13px] text-muted">
                        {task.ownerName}
                        {task.dueDate ? `, tenggat ${fmtDate(task.dueDate)}` : ', tanpa tenggat'}
                        {isLowConfidence(task)
                          ? `, keyakinan ${Math.round(task.confidence * 100)}%`
                          : ''}
                      </p>
                      {task.quote ? (
                        <blockquote className="border-l-2 border-line pl-3 font-mono text-[13px] leading-[1.7] text-muted">
                          {task.quote}
                        </blockquote>
                      ) : null}
                    </div>
                  ) : null}

                  {extension ? (
                    canWrite ? (
                      <form
                        action={decideApprovalAction}
                        className="max-w-[720px] rounded-md border border-line bg-surface"
                      >
                        <input type="hidden" name="approvalId" value={approval.id} />
                        <div className="grid gap-x-3 gap-y-1 px-4 py-3 text-[13px] sm:grid-cols-[120px_1fr]">
                          <span className="text-muted">Tenggat sekarang</span>
                          <span className="font-mono">{task?.dueDate ?? 'tanpa tenggat'}</span>
                          <span className="text-muted">Diusulkan menjadi</span>
                          <span className="font-mono text-flag">
                            {approval.proposedDueDate ?? 'tidak diketahui'}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3">
                          <SubmitButton
                            name="decision"
                            value="approve"
                            label="Setujui perpanjangan"
                            pendingLabel="Menyimpan..."
                            className={btnPrimary}
                          />
                          <SubmitButton
                            name="decision"
                            value="reject"
                            label="Tolak"
                            pendingLabel="Menyimpan..."
                            className={btnSecondary}
                          />
                        </div>
                      </form>
                    ) : (
                      <div className="max-w-[720px] rounded-md border border-line bg-surface px-4 py-3 text-[13px]">
                        <div className="grid gap-x-3 gap-y-1 sm:grid-cols-[120px_1fr]">
                          <span className="text-muted">Tenggat sekarang</span>
                          <span className="font-mono">{task?.dueDate ?? 'tanpa tenggat'}</span>
                          <span className="text-muted">Diusulkan menjadi</span>
                          <span className="font-mono text-flag">
                            {approval.proposedDueDate ?? 'tidak diketahui'}
                          </span>
                        </div>
                      </div>
                    )
                  ) : canWrite ? (
                    <form
                      action={decideApprovalAction}
                      className="max-w-[720px] rounded-md border border-line bg-surface"
                    >
                      <input type="hidden" name="approvalId" value={approval.id} />
                      <div className="grid gap-x-3 gap-y-1 border-b border-line px-4 py-3 text-[13px] sm:grid-cols-[72px_1fr]">
                        <span className="text-muted">Kepada</span>
                        <span className="font-mono">{approval.to}</span>
                        <label htmlFor={`subject-${approval.id}`} className="text-muted">
                          Subjek
                        </label>
                        <input
                          id={`subject-${approval.id}`}
                          name="subject"
                          defaultValue={approval.subject}
                          className="w-full bg-transparent font-medium"
                        />
                      </div>
                      <label className="block">
                        <span className="sr-only">Isi pesan</span>
                        <textarea
                          name="body"
                          rows={Math.min(12, Math.max(3, approval.body.split('\n').length + 1))}
                          defaultValue={approval.body}
                          className="w-full resize-none bg-transparent px-4 py-3 font-mono text-[13px] leading-[1.75]"
                        />
                      </label>
                      <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3">
                        <SubmitButton
                          name="decision"
                          value="approve"
                          label="Setujui dan kirim"
                          pendingLabel="Mengirim..."
                          className={btnPrimary}
                        />
                        <SubmitButton
                          name="decision"
                          value="reject"
                          label="Tolak"
                          pendingLabel="Menyimpan..."
                          className={btnSecondary}
                        />
                      </div>
                    </form>
                  ) : (
                    <div className="max-w-[720px] rounded-md border border-line bg-surface">
                      <div className="grid gap-x-3 gap-y-1 border-b border-line px-4 py-3 text-[13px] sm:grid-cols-[72px_1fr]">
                        <span className="text-muted">Kepada</span>
                        <span className="font-mono">{approval.to}</span>
                        <span className="text-muted">Subjek</span>
                        <span className="font-medium">{approval.subject}</span>
                      </div>
                      <pre className="whitespace-pre-wrap px-4 py-3 font-mono text-[13px] leading-[1.75] text-muted">
                        {approval.body}
                      </pre>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      {decided.length > 0 ? (
        <Section className="mt-10">
          <SectionHead title="Keputusan terakhir" />
          <ul>
            {decided.map((approval) => {
              const task = taskById.get(approval.taskId);
              return (
                <li
                  key={approval.id}
                  className="flex flex-wrap items-baseline gap-x-3 border-t border-line/70 py-3 text-[13px]"
                >
                  <span className="min-w-0 flex-1 truncate">{task?.title ?? approval.taskId}</span>
                  <span className="font-mono text-[12px] text-muted tnum">
                    {fmtDateTime(approval.decidedAt)}
                  </span>
                  <span className={approval.status === 'approved' ? 'text-ink' : 'text-muted'}>
                    {approval.status === 'approved' ? 'disetujui' : 'ditolak'}
                  </span>
                </li>
              );
            })}
          </ul>
        </Section>
      ) : null}
    </div>
  );
}
