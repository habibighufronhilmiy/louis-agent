import { decideApprovalAction, runChaseAction } from '@/app/actions';
import { SubmitButton } from '@/components/submit-button';
import {
  Empty,
  PageTitle,
  Section,
  SectionHead,
  StatusText,
  btnPrimary,
  btnSecondary,
} from '@/components/ui';
import { getDb } from '@/lib/db';
import { env } from '@/lib/env';
import { fmtDateTime } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function ApprovalsPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string; chase?: string }>;
}) {
  const params = await searchParams;
  const db = await getDb();
  const pending = db.approvals.filter((a) => a.status === 'pending');
  const decided = db.approvals
    .filter((a) => a.status !== 'pending')
    .sort((a, b) => (b.decidedAt ?? '').localeCompare(a.decidedAt ?? ''))
    .slice(0, 5);

  const taskById = new Map(db.tasks.map((task) => [task.id, task]));

  return (
    <div>
      <PageTitle meta="Louis menyusun pesan, kamu yang mengirim. Tidak ada yang keluar tanpa persetujuan.">
        Persetujuan
      </PageTitle>

      {params.done ? (
        <p className="mt-6 border-l-2 border-brand bg-surface px-4 py-3 text-sm">Keputusan tersimpan.</p>
      ) : null}

      {params.chase !== undefined ? (
        <p className="mt-6 border-l-2 border-line bg-surface px-4 py-3 text-sm text-muted">
          Penjadwal dijalankan, {params.chase} usulan baru.
        </p>
      ) : null}

      {!env.resendKey ? (
        <p className="mt-6 text-[13px] text-muted">
          Mode demo: email belum dikonfigurasi. Persetujuan tetap tercatat di audit dan inbox, jadi
          alur bisa dinilai tanpa kunci layanan email.
        </p>
      ) : null}

      <Section className="mt-8">
        <SectionHead
          title={`${pending.length} menunggu keputusan`}
          action={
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
          }
        />

        {pending.length === 0 ? (
          <Empty>Tidak ada usulan. Louis hanya menagih saat aturan terpenuhi.</Empty>
        ) : (
          <ul>
            {pending.map((approval) => {
              const task = taskById.get(approval.taskId);
              return (
                <li key={approval.id} className="border-t border-line py-5">
                  <div className="mb-2 flex flex-wrap items-baseline gap-x-3 text-[13px]">
                    <StatusText tone={approval.kind === 'escalate' ? 'danger' : 'flag'}>
                      {approval.kind === 'escalate' ? 'usul eskalasi' : 'usul pengingat'}
                    </StatusText>
                    {task ? <span className="font-medium">{task.title}</span> : null}
                    <span className="ml-auto font-mono text-[12px] text-muted tnum">
                      {fmtDateTime(approval.createdAt)}
                    </span>
                  </div>

                  <form
                    action={decideApprovalAction}
                    className="max-w-[720px] rounded-md border border-line bg-surface"
                  >
                    <input type="hidden" name="approvalId" value={approval.id} />
                    <div className="grid gap-x-3 gap-y-1 border-b border-line px-4 py-3 text-[13px] sm:grid-cols-[72px_1fr]">
                      <span className="text-muted">Kepada</span>
                      <span className="font-mono">{approval.to}</span>
                      <span className="text-muted">Subjek</span>
                      <input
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
