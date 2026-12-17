'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { btnPrimary, btnSecondary } from '@/components/ui';

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="max-w-xl py-10">
      <p className="font-mono text-[12px] uppercase tracking-wide text-muted">Galat</p>
      <h1 className="mt-2 text-[30px] font-semibold leading-tight tracking-[-0.01em]">
        Halaman ini gagal dimuat.
      </h1>
      <p className="mt-3 text-[15px] leading-relaxed text-muted">
        Data yang sudah tersimpan tidak terhapus. Coba muat ulang; kalau masih gagal, kembali ke
        dasbor lalu buka lagi halaman tadi.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={() => retry()} className={btnPrimary}>
          Coba lagi
        </button>
        <Link href="/" className={btnSecondary}>
          Ke dasbor
        </Link>
      </div>
    </div>
  );
}
