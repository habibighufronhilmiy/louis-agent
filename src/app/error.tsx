'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { PageTitle, Section, btnPrimary, btnSecondary, cx } from '@/components/ui';

export default function AppError({
  error,
  reset,
  retry,
}: {
  error: Error & { digest?: string };
  reset: () => void;
  retry?: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const handleRetry = () => {
    if (retry) {
      retry();
      return;
    }
    reset();
  };

  return (
    <div className="max-w-xl">
      <p className="font-mono text-[13px] text-danger">Kendala sistem</p>
      <div className="mt-2">
        <PageTitle meta="Permintaan gagal diproses. Data yang sudah tersimpan tetap aman; coba muat ulang halaman ini atau kembali ke dasbor.">
          Halaman tidak dapat dimuat.
        </PageTitle>
      </div>

      <Section className="mt-8 pt-6">
        <div
          role="alert"
          className="rounded-md border border-danger/30 bg-flagsoft px-4 py-3 text-sm text-danger"
        >
          <p>Terjadi kesalahan tak terduga saat menyiapkan data halaman.</p>
          {error.digest ? (
            <p className="mt-1 font-mono text-[12px]">Kode rujukan: {error.digest}</p>
          ) : null}
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={handleRetry} className={cx(btnPrimary, 'min-h-11')}>
            Coba lagi
          </button>
          <Link href="/" className={cx(btnSecondary, 'min-h-11')}>
            Kembali ke dasbor
          </Link>
        </div>
      </Section>
    </div>
  );
}
