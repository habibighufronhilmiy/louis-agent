import Link from 'next/link';
import { redirect } from 'next/navigation';
import { updatePasswordAction } from '@/app/actions';
import { SubmitButton } from '@/components/submit-button';
import { PageTitle, Section, btnPrimary, inputCls } from '@/components/ui';
import { getSession } from '@/lib/session';
import { isAuthEnabled } from '@/lib/supabase/auth';

export const dynamic = 'force-dynamic';

const MESSAGES: Record<string, string> = {
  'short-password': 'Kata sandi minimal 6 karakter.',
  mismatch: 'Ulangi kata sandi tidak cocok.',
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ err?: string }>;
}) {
  const params = await searchParams;
  if (!isAuthEnabled()) redirect('/login');
  const session = await getSession();

  if (!session?.email) {
    return (
      <div className="mx-auto max-w-md">
        <PageTitle meta="Tautan reset tidak valid atau sudah kedaluwarsa.">
          Reset kata sandi.
        </PageTitle>
        <p className="mt-6 border-l-2 border-line bg-surface px-4 py-3 text-sm text-muted">
          Minta tautan reset baru dari halaman lupa kata sandi.
        </p>
        <Link href="/forgot-password" className={`${btnPrimary} mt-5`}>
          Minta tautan baru
        </Link>
      </div>
    );
  }

  const message = params.err ? (MESSAGES[params.err] ?? params.err) : '';

  return (
    <div className="mx-auto max-w-md">
      <PageTitle meta={`Buat kata sandi baru untuk ${session.email}.`}>Kata sandi baru.</PageTitle>

      {message ? (
        <p
          role="alert"
          className="mt-6 rounded-md border border-danger/30 bg-flagsoft px-4 py-3 text-sm text-danger"
        >
          {message}
        </p>
      ) : null}

      <Section className="mt-8">
        <form action={updatePasswordAction} className="space-y-4 py-5">
          <label className="block">
            <span className="mb-1.5 block text-[13px] text-muted">Kata sandi baru (min. 6 karakter)</span>
            <input
              name="password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              className={`${inputCls} min-h-11 w-full`}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[13px] text-muted">Ulangi kata sandi baru</span>
            <input
              name="confirm"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              className={`${inputCls} min-h-11 w-full`}
            />
          </label>
          <SubmitButton
            label="Simpan kata sandi baru"
            pendingLabel="Menyimpan..."
            className={`${btnPrimary} min-h-11 w-full`}
          />
        </form>
      </Section>
    </div>
  );
}
