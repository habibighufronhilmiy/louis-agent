import Link from 'next/link';
import { PageTitle, Section, btnPrimary, btnSecondary, cx } from '@/components/ui';

export default function NotFound() {
  return (
    <div className="max-w-xl">
      <p className="font-mono text-[13px] text-muted">404</p>
      <div className="mt-2">
        <PageTitle meta="Tautan mungkin salah ketik, sudah tidak berlaku, atau rapat dan tugas yang dicari tidak tersedia.">
          Halaman tidak ditemukan.
        </PageTitle>
      </div>

      <Section className="mt-8 pt-6">
        <div className="flex flex-wrap gap-3">
          <Link href="/" className={cx(btnPrimary, 'min-h-11')}>
            Kembali ke dasbor
          </Link>
          <Link href="/tasks" className={cx(btnSecondary, 'min-h-11')}>
            Lihat daftar tugas
          </Link>
        </div>
      </Section>
    </div>
  );
}
