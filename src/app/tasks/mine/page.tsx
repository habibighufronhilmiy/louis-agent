import Link from 'next/link';
import { logoutAction } from '@/app/auth-actions';
import { SubmitButton } from '@/components/submit-button';
import { Empty, PageTitle, Section, SectionHead, StatusText, btnSecondary } from '@/components/ui';
import { memberLink } from '@/features/tasks/member-link';
import { dueInfo, statusWord } from '@/features/tasks/view';
import { getViewer } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { fmtDate } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function MyTasksPage() {
  const viewer = await getViewer();

  if (!viewer.authEnabled) {
    return (
      <div>
        <PageTitle meta="Login belum dikonfigurasi di server ini.">Tugas saya</PageTitle>
        <p className="mt-6 border-l-2 border-line bg-surface px-4 py-3 text-sm text-muted">
          Sementara login belum aktif, semua halaman bisa dibaca terbuka. Lihat daftar lengkap di{' '}
          <Link href="/tasks" className="font-medium text-brand hover:underline">
            Tugas
          </Link>
          .
        </p>
      </div>
    );
  }

  if (!viewer.email) {
    return (
      <div>
        <PageTitle meta="Masuk dulu untuk melihat tugas yang ditugaskan ke email Anda.">
          Tugas saya
        </PageTitle>
        <Link href="/login?next=/tasks/mine" className={`${btnSecondary} mt-6`}>
          Masuk
        </Link>
      </div>
    );
  }

  if (!viewer.role) {
    return (
      <div>
        <PageTitle meta={`Akun ${viewer.email} belum terdaftar sebagai anggota tim.`}>
          Tugas saya
        </PageTitle>
        <p className="mt-6 border-l-2 border-line bg-surface px-4 py-3 text-sm text-muted">
          Minta PM menambahkan email ini di halaman Tim, lalu muat ulang halaman ini. Anda juga tetap
          bisa membuka tautan tugas yang dikirim lewat email.
        </p>
        <form action={logoutAction} className="mt-4">
          <SubmitButton label="Keluar" pendingLabel="Keluar..." className={btnSecondary} />
        </form>
      </div>
    );
  }

  if (viewer.role === 'pm') {
    return (
      <div>
        <PageTitle meta={`Masuk sebagai ${viewer.email} (PM).`}>Tugas saya</PageTitle>
        <p className="mt-6 border-l-2 border-line bg-surface px-4 py-3 text-sm">
          Akun PM mengelola semua tugas lewat halaman{' '}
          <Link href="/tasks" className="font-medium text-brand hover:underline">
            Tugas
          </Link>
          .
        </p>
      </div>
    );
  }

  const db = await getDb();
  const personId = viewer.person?.id;
  const tasks = db.tasks
    .filter((t) => t.ownerId === personId && t.status !== 'draft' && t.status !== 'dropped')
    .sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'));

  return (
    <div>
      <PageTitle meta={`${viewer.name} · ${viewer.email}`}>Tugas saya</PageTitle>

      <form action={logoutAction} className="mt-4">
        <SubmitButton label="Keluar" pendingLabel="Keluar..." className={btnSecondary} />
      </form>

      <Section className="mt-8">
        <SectionHead
          title={`${tasks.length} tugas`}
          hint="dibuka lewat tautan pribadi di bawah; PM menerima usulan eskalasi"
        />
        {tasks.length === 0 ? (
          <Empty>Belum ada tugas yang ditugaskan ke email ini.</Empty>
        ) : (
          <ul>
            {tasks.map((task) => {
              const due = dueInfo(task);
              const link = memberLink(task);
              return (
                <li key={task.id} className="border-t border-line/70 py-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <p className="min-w-0 flex-1 text-[15px] font-medium">{task.title}</p>
                    <StatusText tone={due.tone}>{due.label}</StatusText>
                  </div>
                  <p className="mt-1 text-[13px] text-muted">
                    {statusWord(task)}
                    {task.dueDate ? ` · tenggat ${fmtDate(task.dueDate)}` : ' · tanpa tenggat'}
                  </p>
                  {link ? (
                    <Link
                      href={link}
                      className="mt-2 inline-block text-[13px] font-medium text-brand hover:underline"
                    >
                      Buka tugas dan pilih aksi
                    </Link>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </Section>
    </div>
  );
}
