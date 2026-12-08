import type { Metadata } from 'next';
import Link from 'next/link';
import { IBM_Plex_Mono, IBM_Plex_Sans } from 'next/font/google';
import { Nav } from '@/components/nav';
import './globals.css';

const sans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-sans',
  display: 'swap',
});

const mono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-ibm-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Louis, agen tindak lanjut rapat',
  description:
    'Louis mengubah transkrip rapat menjadi tugas yang punya pemilik dan tenggat, lalu menagihnya sampai selesai. Setiap pengingat menunggu persetujuan manusia.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${sans.variable} ${mono.variable}`}>
      <body>
        <header className="bg-brand">
          <div className="mx-auto flex h-14 max-w-5xl items-center gap-5 px-6 sm:h-16">
            <Link href="/" className="flex items-baseline gap-2 text-white">
              <span className="text-xl font-semibold tracking-tight">Louis</span>
              <span className="hidden text-xs text-brandink/60 sm:inline">
                tindak lanjut rapat
              </span>
            </Link>
            <div className="hidden sm:block">
              <Nav />
            </div>
            <Link
              href="/meetings/new"
              className="ml-auto inline-flex h-9 items-center whitespace-nowrap rounded-lg bg-lime px-3.5 text-sm font-medium text-brand transition-colors hover:bg-lime/90 sm:px-4"
            >
              Rapat baru
            </Link>
          </div>
          <div className="border-t border-white/10 px-6 py-2 sm:hidden">
            <Nav />
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-6 py-10">{children}</main>
        <footer className="mx-auto max-w-5xl px-6 pb-12 text-xs text-muted">
          Data demo sintetis. Louis tidak pernah mengirim pesan tanpa persetujuan manusia.
        </footer>
      </body>
    </html>
  );
}
