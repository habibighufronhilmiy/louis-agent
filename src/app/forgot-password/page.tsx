import Link from 'next/link';
import { forgotPasswordAction } from '@/app/actions';
import { SubmitButton } from '@/components/submit-button';
import { PageTitle, Section, btnPrimary, inputCls } from '@/components/ui';
import { isAuthEnabled } from '@/lib/supabase/auth';

export const dynamic = 'force-dynamic';

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ err?: string }>;
}) {
  const params = await searchParams;
  const configured = isAuthEnabled();

  return (
    <div className="mx-auto max-w-md">
      <PageTitle meta="Masukkan email akunmu. Jika terdaftar, kami kirim tautan untuk membuat kata sandi baru.">
        Lupa kata sandi.
      </PageTitle>

      {params.err === 'missing' ? (
        <p
          role="alert"
          className="mt-6 rounded-md border border-danger/30 bg-flagsoft px-4 py-3 text-sm text-danger"
        >
          Email wajib diisi.
        </p>
      ) : null}

      {!configured ? (
        <p className="mt-6 border-l-2 border-line bg-surface px-4 py-3 text-sm text-muted">
          Autentikasi belum dikonfigurasi di server ini.
        </p>
      ) : (
        <Section className="mt-8">
          <form action={forgotPasswordAction} className="space-y-4 py-5">
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-muted">Email</span>
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                className={`${inputCls} min-h-11 w-full font-mono text-[13px]`}
              />
            </label>
            <SubmitButton
              label="Kirim tautan reset"
              pendingLabel="Mengirim..."
              className={`${btnPrimary} min-h-11 w-full`}
            />
          </form>
          <p className="pb-4 text-[13px] text-muted">
            Ingat kata sandinya?{' '}
            <Link href="/login" className="font-medium text-brand hover:underline">
              Kembali ke halaman masuk
            </Link>
          </p>
        </Section>
      )}
    </div>
  );
}
