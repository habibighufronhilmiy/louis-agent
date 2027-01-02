import Link from 'next/link';
import { googleLoginAction, loginAction, logoutAction } from '@/app/actions';
import { SubmitButton } from '@/components/submit-button';
import { PageTitle, Section, SectionHead, btnPrimary, btnSecondary, cx, inputCls } from '@/components/ui';
import { loginErrorMessage, safeNextPath } from '@/features/auth/view';
import { env } from '@/lib/env';
import { currentUser, getSession } from '@/lib/session';
import { isAuthEnabled } from '@/lib/supabase/auth';

export const dynamic = 'force-dynamic';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; err?: string; msg?: string; email?: string }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  const authEnabled = isAuthEnabled();
  const session = await getSession();

  const error = loginErrorMessage(params.err);
  const notice =
    params.msg === 'registered'
      ? 'Akun berhasil dibuat. Periksa email jika perlu konfirmasi, lalu masuk.'
      : params.msg === 'signedout'
        ? 'Kamu sudah keluar dari sesi sebelumnya.'
        : params.msg === 'reset-sent'
          ? 'Jika email terdaftar, tautan untuk membuat kata sandi baru sudah dikirim. Cek kotak masuk atau spam.'
          : '';

  const demoPmEmail = (process.env.DEMO_PM_EMAIL || env.demoPmEmail).trim();
  const demoPmPassword = (process.env.DEMO_PM_PASSWORD || env.demoPmPassword).trim();

  return (
    <div className="mx-auto max-w-md">
      <PageTitle meta="Publik tetap bisa membaca dasbor, tugas, dan audit. Aksi yang mengubah data hanya untuk PM.">
        Masuk ke Louis.
      </PageTitle>

      {error ? (
        <div
          role="alert"
          className="mt-6 rounded-md border border-danger/30 bg-flagsoft px-4 py-3 text-sm text-danger"
        >
          {error}
        </div>
      ) : null}

      {notice ? (
        <p role="status" className="mt-6 border-l-2 border-brand bg-surface px-4 py-3 text-sm">
          {notice}
        </p>
      ) : null}

      {!authEnabled ? (
        <Section className="mt-8 pt-6">
          <div className="border-l-2 border-brand bg-surface px-4 py-3.5 text-sm leading-relaxed">
            <p className="font-medium text-ink">Autentikasi belum dikonfigurasi.</p>
            <p className="mt-1 text-muted">
              Mode demo terbuka sedang aktif sebagai{' '}
              <span className="font-medium text-ink">{currentUser.name}</span> (PM,{' '}
              <span className="font-mono text-[13px]">{currentUser.email}</span>). Isi{' '}
              <code className="font-mono text-[12px]">NEXT_PUBLIC_SUPABASE_URL</code> dan{' '}
              <code className="font-mono text-[12px]">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> untuk
              mengaktifkan login Google serta email dan kata sandi.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/" className={cx(btnPrimary, 'min-h-11')}>
              Buka dasbor
            </Link>
            <Link href="/tasks/mine" className={cx(btnSecondary, 'min-h-11')}>
              Lihat tugas saya
            </Link>
          </div>
        </Section>
      ) : session ? (
        <Section className="mt-8 pt-6">
          <div className="rounded border border-line bg-surface p-4 text-sm">
            <p className="text-muted">Kamu sedang masuk sebagai</p>
            <p className="mt-1 text-[15px] font-medium text-ink">{session.name}</p>
            <p className="mt-0.5 font-mono text-[13px] text-muted">
              {session.email}{' '}
              {session.workspaceId
                ? `(${session.role === 'pm' ? 'PM' : 'Anggota'})`
                : '(belum punya workspace)'}
            </p>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link
              href={
                !session.workspaceId
                  ? '/onboarding'
                  : session.role === 'member'
                    ? '/tasks/mine'
                    : next
              }
              className={cx(btnPrimary, 'min-h-11')}
            >
              {!session.workspaceId
                ? 'Buat workspace'
                : session.role === 'member'
                  ? 'Buka tugas saya'
                  : 'Lanjut ke dasbor'}
            </Link>
            <form action={logoutAction}>
              <SubmitButton
                label="Keluar"
                pendingLabel="Keluar..."
                className={cx(btnSecondary, 'min-h-11')}
              />
            </form>
          </div>
        </Section>
      ) : (
        <Section className="mt-8 pt-6">
          <form action={googleLoginAction}>
            <input type="hidden" name="next" value={next} />
            <SubmitButton
              label="Masuk dengan Google"
              pendingLabel="Mengarahkan ke Google..."
              icon={
                <svg className="size-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
              }
              className="inline-flex min-h-11 w-full items-center justify-center gap-2.5 rounded-md border border-line bg-white px-4 py-2 text-sm font-medium text-ink shadow-xs transition hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            />
          </form>

          <div className="my-6 flex items-center gap-3 text-[12px] text-muted">
            <span className="h-px flex-1 bg-line" aria-hidden="true" />
            <span>atau pakai email dan kata sandi</span>
            <span className="h-px flex-1 bg-line" aria-hidden="true" />
          </div>

          <form action={loginAction} className="space-y-4">
            <input type="hidden" name="next" value={next} />
            <div>
              <label htmlFor="login-email" className="block text-[13px] font-medium text-ink">
                Email
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                defaultValue={params.email ?? ''}
                placeholder="nama@studio.test"
                className={cx(inputCls, 'mt-1.5 min-h-11 w-full')}
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-[13px] font-medium text-ink">
                Kata sandi
              </label>
              <input
                id="login-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className={cx(inputCls, 'mt-1.5 min-h-11 w-full')}
              />
              <p className="mt-2 text-right text-[13px]">
                <Link href="/forgot-password" className="font-medium text-brand hover:underline">
                  Lupa kata sandi?
                </Link>
              </p>
            </div>

            <SubmitButton
              label="Masuk"
              pendingLabel="Memeriksa..."
              className={cx(btnPrimary, 'min-h-11 w-full')}
            />
          </form>

          <p className="mt-5 text-[13px] text-muted">
            Belum punya akun?{' '}
            <Link
              href="/register"
              className="inline-flex min-h-11 items-center font-medium text-brand hover:underline"
            >
              Daftar sebagai anggota
            </Link>
          </p>
        </Section>
      )}

      <Section className="mt-8">
        <SectionHead title="Akun uji juri" hint="untuk mencoba alur PM dan anggota" />
        <div className="rounded border border-line bg-surface p-4 text-[13px] leading-relaxed">
          {demoPmEmail && demoPmPassword ? (
            <dl className="space-y-1.5">
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-muted">Peran</dt>
                <dd className="font-medium text-ink">Project Manager (PM)</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-muted">Email</dt>
                <dd className="font-mono text-ink">{demoPmEmail}</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-muted">Kata sandi</dt>
                <dd className="font-mono text-ink">{demoPmPassword}</dd>
              </div>
            </dl>
          ) : !authEnabled ? (
            <p className="text-muted">
              Sesi ini berjalan pada mode demo terbuka sebagai{' '}
              <span className="font-mono text-ink">{currentUser.email}</span> (PM). Semua gerbang
              persetujuan dan halaman anggota bertoken dapat diuji langsung tanpa memasukkan sandi.
            </p>
          ) : (
            <p className="text-muted">
              Akun uji juri belum disiapkan pada environment ini (
              <code className="font-mono text-[12px]">DEMO_PM_EMAIL</code> dan{' '}
              <code className="font-mono text-[12px]">DEMO_PM_PASSWORD</code> belum diisi; jalankan{' '}
              <code className="font-mono text-[12px]">npm run setup:auth</code> setelah mengisinya).
              Sementara itu, kamu bisa masuk memakai Google atau mendaftar sebagai anggota baru.
            </p>
          )}
        </div>
      </Section>
    </div>
  );
}
