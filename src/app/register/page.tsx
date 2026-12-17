import Link from 'next/link';
import { redirect } from 'next/navigation';
import { registerAction } from '@/app/auth-actions';
import { SubmitButton } from '@/components/submit-button';
import { PageTitle, btnPrimary, inputCls } from '@/components/ui';
import { authConfigured, getViewer } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ err?: string; email?: string }>;
}) {
  const params = await searchParams;
  const viewer = await getViewer();
  if (viewer.email && !params.err) {
    redirect(viewer.role === 'pm' ? '/' : viewer.role === 'member' ? '/tasks/mine' : '/login');
  }
  const configured = authConfigured();

  return (
    <div className="mx-auto max-w-md">
      <PageTitle meta="Daftar dengan email yang sudah didaftarkan PM, lalu buka Tugas saya.">
        Daftar
      </PageTitle>

      {!configured ? (
        <p className="mt-6 border-l-2 border-line bg-surface px-4 py-3 text-sm text-muted">
          Autentikasi belum dikonfigurasi di server ini. Pendaftaran belum bisa dipakai.
        </p>
      ) : null}

      {params.err ? (
        <p
          role="alert"
          className="mt-6 rounded-md border border-danger/30 bg-flagsoft px-4 py-3 text-sm text-danger"
        >
          {params.err}
        </p>
      ) : null}

      <form action={registerAction} className="mt-8 space-y-4 border-t border-line pt-6">
        <label className="block">
          <span className="mb-1.5 block text-[13px] text-muted">Email</span>
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            defaultValue={params.email ?? ''}
            className={`${inputCls} w-full font-mono text-[13px]`}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[13px] text-muted">Kata sandi (minimal 8 karakter)</span>
          <input
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className={`${inputCls} w-full`}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[13px] text-muted">Ulangi kata sandi</span>
          <input
            name="confirm"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className={`${inputCls} w-full`}
          />
        </label>
        <SubmitButton label="Daftar" pendingLabel="Mendaftarkan..." className={`${btnPrimary} w-full`} />
      </form>

      <p className="mt-4 text-[13px] text-muted">
        Sudah punya akun?{' '}
        <Link href="/login" className="font-medium text-brand hover:underline">
          Masuk
        </Link>
      </p>
    </div>
  );
}
