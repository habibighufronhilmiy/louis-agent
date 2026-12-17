import Link from 'next/link';
import { btnPrimary, btnSecondary } from '@/components/ui';

export default function NotFound() {
  return (
    <div className="max-w-xl py-10">
      <p className="font-mono text-[12px] uppercase tracking-wide text-muted">404</p>
      <h1 className="mt-2 text-[30px] font-semibold leading-tight tracking-[-0.01em]">
        Halaman tidak ditemukan.
      </h1>
      <p className="mt-3 text-[15px] leading-relaxed text-muted">
        Tautan mungkin sudah berubah atau datanya tidak ada. Cek kembali alamatnya, atau mulai dari
        dasbor.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/" className={btnPrimary}>
          Ke dasbor
        </Link>
        <Link href="/tasks" className={btnSecondary}>
          Lihat tugas
        </Link>
      </div>
    </div>
  );
}
