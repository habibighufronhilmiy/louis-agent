import Link from 'next/link';
import { redirect } from 'next/navigation';
import { googleLoginAction, loginAction, logoutAction } from '@/app/auth-actions';
import { SubmitButton } from '@/components/submit-button';
import { PageTitle, btnPrimary, btnSecondary, inputCls } from '@/components/ui';
import {authConfigured, getViewer } from '@/lib/auth';
import { safeNext } from '@/lib/auth/safe-next';
import { env } from '@/lib/env';

export const dynamic = 'force-dynamic';

const ERRORS: Record<string, string> = {
  forbidden: 'Halaman atau aksi itu hanya untuk PM. Masuk dengan akun PM terlebih dahulu.',
  notconfigured:
    'Login belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_ANON_KEY dan aktifkan Auth di Supabase.',
  oauth: 'Masuk dengan Google gagal atau dibatalkan. Coba lagi.',
  google: 'Google OAuth belum diaktifkan di Supabase. Gunakan email dan kata sandi.',
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; err?: string; msg?: string; email?: string }>;
}) {
  const params = await searchParams;
  const next = safeNext(params.next);
  const viewer = await getViewer();
  const configured = authConfigured();

  if (viewer.email && !params.err) {
    if (viewer.role === 'pm') redirect(next);
    if (viewer.role === 'member') redirect('/tasks/mine');
  }

  const error = params.err ? (ERRORS[params.err] ?? params.err) : '';
  const notice = params.msg === 'registered' ? 'Akun dibuat. Silakan masuk.' : '';

  return (
    <div className="mx-auto max-w-md">
      <PageTitle meta="Publik tetap bisa membaca dasbor, tugas, dan audit. Aksi yang mengubah data hanya untuk PM.">
        Masuk
      </PageTitle>

      {error ? (
        <p
          role="alert"
          className="mt-6 rounded-md border border-danger/30 bg-flagsoft px-4 py-3 text-sm text-danger"
        >
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="mt-6 border-l-2 border-brand bg-surface px-4 py-3 text-sm">{notice}</p>
      ) : null}

      {viewer.email ? (
        <div className="mt-6 border-l-2 border-line bg-surface px-4 py-3 text-sm">
          <p>
            Masuk sebagai <span className="font-mono text-[13px]">{viewer.email}</span>
            {viewer.role === 'pm'
              ? ' (PM)'
              : viewer.role === 'member'
                ? ' (anggota)'
                : ' — email ini belum diundang PM.'}
          </p>
          <form action={logoutAction} className="mt-3">
            <SubmitButton label="Keluar" pendingLabel="Keluar..." className={btnSecondary} />
          </form>
        </div>
      ) : null}

      {!configured ? (
        <p className="mt-6 border-l-2 border-line bg-surface px-4 py-3 text-sm text-muted">
          Autentikasi belum aktif, jadi aplikasi berjalan dalam mode demo terbuka. Untuk menyalakan
          login: aktifkan Email/Google di Supabase Auth, lalu isi{' '}
          <code className="font-mono text-[12px]">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> di env.
        </p>
      ) : null}

      <section className="mt-8 border-t border-line pt-6">
        <form action={googleLoginAction}>
          <input type="hidden" name="next" value={next} />
          <SubmitButton
            label="Masuk dengan Google"
            pendingLabel="Mengarahkan..."
            className={`${btnSecondary} w-full`}
          />
        </form>

        <div className="my-6 flex items-center gap-3 text-[12px] uppercase tracking-wide text-muted">
          <span className="h-px flex-1 bg-line" />
          atau
          <span className="h-px flex-1 bg-line" />
        </div>

        <form action={loginAction} className="space-y-4">
          <input type="hidden" name="next" value={next} />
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
            <span className="mb-1.5 block text-[13px] text-muted">Kata sandi</span>
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className={`${inputCls} w-full`}
            />
          </label>
          <SubmitButton label="Masuk" pendingLabel="Memeriksa..." className={`${btnPrimary} w-full`} />
        </form>

        <p className="mt-4 text-[13px] text-muted">
          Belum punya akun?{' '}
          <Link href="/register" className="font-medium text-brand hover:underline">
            Daftar dengan email
          </Link>
          . Akun baru berperan anggota sampai PM mengundang email Anda.
        </p>
      </section>

      <section className="mt-8 border-t border-line pt-6">
        <h2 className="text-[15px] font-semibold">Akun uji juri</h2>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">
          Data demo sintetis. Akun ini berperan PM agar semua tombol persetujuan bisa dicoba.
        </p>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 font-mono text-[13px]">
          <dt className="text-muted">Email</dt>
          <dd>{env.demoPmEmail}</dd>
          <dt className="text-muted">Sandi</dt>
          <dd>{env.demoPmPassword}</dd>
        </dl>
      </section>
    </div>
  );
}
