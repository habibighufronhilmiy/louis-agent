import Link from 'next/link';
import { deleteWorkspaceAction, renameWorkspaceAction } from '@/app/actions';
import { SubmitButton } from '@/components/submit-button';
import { PageTitle, Section, SectionHead, btnPrimary, btnSecondary, inputCls } from '@/components/ui';
import { getDb } from '@/lib/db';
import { requirePagePm } from '@/lib/guards';
import { DEFAULT_WORKSPACE_ID, workspaceIdOf } from '@/lib/tenancy';

export const dynamic = 'force-dynamic';

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; err?: string }>;
}) {
  const { saved, err } = await searchParams;
  const session = await requirePagePm('/settings');
  const workspaceId = session.workspaceId ?? DEFAULT_WORKSPACE_ID;
  const db = await getDb();
  const workspace = (db.workspaces ?? []).find((w) => w.id === workspaceId);
  const isDemo = workspaceId === DEFAULT_WORKSPACE_ID;
  const memberCount = db.people.filter((p) => workspaceIdOf(p) === workspaceId).length;

  return (
    <div>
      <Link href="/" className="text-[13px] text-muted transition-colors hover:text-brand">
        Kembali ke dasbor
      </Link>

      <div className="mt-4">
        <PageTitle meta={`Workspace ${workspace?.name ?? workspaceId} · ${memberCount} anggota.`}>
          Pengaturan workspace.
        </PageTitle>
      </div>

      {saved === 'renamed' ? (
        <p role="status" className="mt-6 border-l-2 border-brand bg-surface px-4 py-3 text-sm">
          Nama workspace tersimpan.
        </p>
      ) : null}
      {err ? (
        <p
          role="alert"
          className="mt-6 rounded-md border border-danger/30 bg-flagsoft px-4 py-3 text-sm text-danger"
        >
          {err}
        </p>
      ) : null}

      <Section className="mt-8">
        <SectionHead title="Nama workspace" hint="terlihat oleh semua anggota tim" />
        <form action={renameWorkspaceAction} className="flex flex-wrap items-end gap-4 py-5">
          <label className="min-w-64 flex-1">
            <span className="mb-1.5 block text-[13px] text-muted">Nama tim / perusahaan</span>
            <input
              name="workspaceName"
              required
              minLength={2}
              maxLength={80}
              defaultValue={workspace?.name ?? ''}
              className={`${inputCls} min-h-11 w-full`}
            />
          </label>
          <SubmitButton
            label="Simpan nama"
            pendingLabel="Menyimpan..."
            className={`${btnPrimary} min-h-11`}
          />
        </form>
      </Section>

      <Section className="mt-10">
        <SectionHead title="Hapus workspace" hint="tidak bisa dibatalkan" />
        {isDemo ? (
          <p className="py-5 text-[13px] text-muted">
            Workspace demo tidak dapat dihapus agar data contoh untuk juri tetap tersedia.
          </p>
        ) : (
          <form action={deleteWorkspaceAction} className="space-y-4 py-5">
            <p className="max-w-xl text-sm leading-relaxed text-muted">
              Semua anggota, rapat, transkrip, tugas, persetujuan, dan audit di workspace ini akan
              dihapus permanen. Akun login anggota tidak ikut terhapus, tetapi mereka kehilangan akses
              ke workspace ini.
            </p>
            <label className="block max-w-xs">
              <span className="mb-1.5 block text-[13px] text-muted">
                Ketik <span className="font-mono text-ink">HAPUS</span> untuk konfirmasi
              </span>
              <input
                name="confirm"
                required
                autoComplete="off"
                className={`${inputCls} min-h-11 w-full font-mono text-[13px]`}
              />
            </label>
            <SubmitButton
              label="Hapus workspace permanen"
              pendingLabel="Menghapus..."
              className={`${btnSecondary} min-h-11 border-danger/40 text-danger`}
            />
          </form>
        )}
      </Section>
    </div>
  );
}
