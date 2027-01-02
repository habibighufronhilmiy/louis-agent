import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createWorkspaceAction, logoutAction } from '@/app/actions';
import { SubmitButton } from '@/components/submit-button';
import { PageTitle, Section, SectionHead, btnPrimary, inputCls } from '@/components/ui';
import { getSession } from '@/lib/session';
import { isAuthEnabled } from '@/lib/supabase/auth';

export const dynamic = 'force-dynamic';

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ err?: string }>;
}) {
  const params = await searchParams;
  if (!isAuthEnabled()) redirect('/');
  const session = await getSession();
  if (!session?.email) redirect('/login?next=/onboarding');
  if (session.workspaceId) redirect(session.role === 'pm' ? '/' : '/tasks/mine');

  return (
    <div className="mx-auto max-w-md">
      <PageTitle meta="Akun kamu belum tergabung di tim mana pun. Buat workspace baru dan kamu otomatis menjadi PM di workspace itu; datanya terpisah dari workspace lain.">
        Buat workspace kamu.
      </PageTitle>

      <p className="mt-4 font-mono text-[13px] text-muted">{session.email}</p>

      {params.err ? (
        <p
          role="alert"
          className="mt-6 rounded-md border border-danger/30 bg-flagsoft px-4 py-3 text-sm text-danger"
        >
          {params.err}
        </p>
      ) : null}

      <Section className="mt-8">
        <SectionHead title="Workspace baru" hint="nama tim atau agensi" />
        <form action={createWorkspaceAction} className="space-y-4 py-5">
          <label className="block">
            <span className="mb-1.5 block text-[13px] text-muted">Nama kamu</span>
            <input
              name="name"
              required
              minLength={2}
              maxLength={80}
              defaultValue={session.name}
              className={`${inputCls} min-h-11 w-full`}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[13px] text-muted">Nama tim / perusahaan</span>
            <input
              name="workspaceName"
              required
              minLength={2}
              maxLength={80}
              placeholder="Studio Nusa Digital"
              className={`${inputCls} min-h-11 w-full`}
            />
          </label>
          <SubmitButton
            label="Buat workspace & mulai sebagai PM"
            pendingLabel="Membuat workspace..."
            className={`${btnPrimary} min-h-11 w-full`}
          />
        </form>

        <p className="border-t border-line py-4 text-[13px] leading-relaxed text-muted">
          Sudah diundang PM ke sebuah tim? Pastikan kamu masuk memakai email yang sama dengan
          yang didaftarkan PM.{' '}
          <Link href="/login" className="font-medium text-brand hover:underline">
            Ganti akun
          </Link>
          .
        </p>
        <form action={logoutAction} className="pb-4">
          <SubmitButton label="Keluar" pendingLabel="Keluar..." className={btnPrimary} />
        </form>
      </Section>
    </div>
  );
}
