import Link from 'next/link';
import { registerAction } from '@/app/actions';
import { SubmitButton } from '@/components/submit-button';
import { PageTitle, Section, btnPrimary, btnSecondary, cx, inputCls } from '@/components/ui';
import { registerErrorMessage, safeNextPath } from '@/features/auth/view';
import { isAuthEnabled } from '@/lib/supabase/auth';

export const dynamic = 'force-dynamic';

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; err?: string; name?: string; email?: string }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  const authEnabled = isAuthEnabled();
  const error = registerErrorMessage(params.err);

  return (
    <div className="mx-auto max-w-md">
      <PageTitle meta="Akun baru mendapat peran anggota untuk melihat daftar tugas sendiri. Hak PM hanya ditetapkan lewat direktori Tim.">
        Buat akun.
      </PageTitle>

      {error ? (
        <div
          role="alert"
          className="mt-6 rounded-md border border-danger/30 bg-flagsoft px-4 py-3 text-sm text-danger"
        >
          {error}
        </div>
      ) : null}

      {!authEnabled ? (
        <Section className="mt-8 pt-6">
          <div className="border-l-2 border-brand bg-surface px-4 py-3.5 text-sm leading-relaxed">
            <p className="font-medium text-ink">Pendaftaran belum aktif.</p>
            <p className="mt-1 text-muted">
              Autentikasi Supabase belum dikonfigurasi, jadi aplikasi berjalan dalam mode demo
              terbuka. Kamu bisa langsung menggunakan aplikasi tanpa membuat akun.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/" className={cx(btnPrimary, 'min-h-11')}>
              Buka dasbor
            </Link>
            <Link href="/login" className={cx(btnSecondary, 'min-h-11')}>
              Kembali ke halaman masuk
            </Link>
          </div>
        </Section>
      ) : (
        <Section className="mt-8 pt-6">
          <form action={registerAction} className="space-y-4">
            <input type="hidden" name="next" value={next} />

            <div>
              <label htmlFor="register-name" className="block text-[13px] font-medium text-ink">
                Nama lengkap
              </label>
              <input
                id="register-name"
                name="name"
                type="text"
                autoComplete="name"
                required
                minLength={2}
                defaultValue={params.name ?? ''}
                placeholder="Rani Kusuma"
                className={cx(inputCls, 'mt-1.5 min-h-11 w-full')}
              />
            </div>

            <div>
              <label htmlFor="register-email" className="block text-[13px] font-medium text-ink">
                Email
              </label>
              <input
                id="register-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                defaultValue={params.email ?? ''}
                placeholder="rani@studio.test"
                className={cx(inputCls, 'mt-1.5 min-h-11 w-full')}
              />
            </div>

            <div>
              <label htmlFor="register-password" className="block text-[13px] font-medium text-ink">
                Kata sandi
              </label>
              <input
                id="register-password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                aria-describedby="register-password-hint"
                className={cx(inputCls, 'mt-1.5 min-h-11 w-full')}
              />
              <p id="register-password-hint" className="mt-1 text-[12px] text-muted">
                Minimal 6 karakter.
              </p>
            </div>

            <SubmitButton
              label="Daftar"
              pendingLabel="Membuat akun..."
              className={cx(btnPrimary, 'min-h-11 w-full')}
            />
          </form>

          <p className="mt-5 text-[13px] text-muted">
            Sudah punya akun?{' '}
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center font-medium text-brand hover:underline"
            >
              Masuk di sini
            </Link>
          </p>
        </Section>
      )}
    </div>
  );
}
