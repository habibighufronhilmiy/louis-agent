import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'Louis — agen tindak lanjut rapat',
  description:
    'Louis mengubah transkrip rapat menjadi tugas yang punya pemilik dan tenggat, lalu menagihnya sampai selesai. Setiap pengingat menunggu persetujuan manusia.',
};

const NAV = [
  { href: '/', label: 'Dasbor' },
  { href: '/meetings/new', label: 'Rapat baru' },
  { href: '/tasks', label: 'Tugas' },
  { href: '/approvals', label: 'Persetujuan' },
  { href: '/audit', label: 'Audit' },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <header className="border-b border-line bg-surface/80">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-8 gap-y-3 px-6 py-4">
            <Link href="/" className="flex items-baseline gap-2">
              <span className="font-serif text-xl tracking-tight">Louis</span>
              <span className="hidden text-xs text-muted sm:inline">
                tindak lanjut rapat
              </span>
            </Link>
            <nav aria-label="Navigasi utama" className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="text-muted transition-colors hover:text-ink"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-6 py-10">{children}</main>
        <footer className="mx-auto max-w-5xl px-6 pb-10 text-xs text-muted">
          Data demo sintetis. Louis tidak pernah mengirim pesan tanpa persetujuan manusia.
        </footer>
      </body>
    </html>
  );
}
