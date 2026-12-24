import Link from 'next/link';
import { btnPrimary, cx } from '@/components/ui';

export function PmOnlyNotice({ action, next }: { action: string; next: string }) {
  return (
    <div className="my-5 border-l-2 border-brand bg-surface px-4 py-3.5 text-sm leading-relaxed">
      <p className="font-medium text-ink">Masuk sebagai PM untuk {action}.</p>
      <p className="mt-1 text-[13px] text-muted">
        Halaman ini tetap bisa dibaca, tetapi aksi yang mengubah data hanya terbuka untuk akun PM.
      </p>
      <div className="mt-3">
        <Link
          href={`/login?next=${encodeURIComponent(next)}`}
          className={cx(btnPrimary, 'min-h-11')}
        >
          Masuk sebagai PM
        </Link>
      </div>
    </div>
  );
}
