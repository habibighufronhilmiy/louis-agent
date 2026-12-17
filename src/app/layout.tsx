import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { IBM_Plex_Mono, IBM_Plex_Sans } from 'next/font/google';
import { logoutAction } from '@/app/auth-actions';
import { Nav } from '@/components/nav';
import { BottomNav } from '@/components/bottom-nav';
import { getViewer } from '@/lib/auth';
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

export const viewport: Viewport = {
  themeColor: '#0e3b2e',
};

export const metadata: Metadata = {
  title: 'Louis, agen tindak lanjut rapat',
  description:
    'Louis mengubah transkrip rapat menjadi tugas yang punya pemilik dan tenggat, lalu menagihnya sampai selesai. Setiap pengingat menunggu persetujuan manusia.',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  const isPm = viewer.role === 'pm';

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
            <div className="ml-auto flex items-center gap-3 sm:gap-4">
              {viewer.authEnabled && !viewer.email ? (
                <Link
                  href="/login"
                  className="whitespace-nowrap text-[13px] text-brandink/80 transition-colors hover:text-white"
                >
                  Masuk
                </Link>
              ) : null}
              {viewer.authEnabled && viewer.email ? (
                <>
                  <Link
                    href={viewer.role === 'member' ? '/tasks/mine' : '/login'}
                    className="hidden max-w-32 truncate text-[13px] text-brandink/80 transition-colors hover:text-white sm:inline"
                    title={viewer.email}
                  >
                    {viewer.role === 'member' ? 'Tugas saya' : viewer.name}
                  </Link>
                  <form action={logoutAction}>
                    <button
                      type="submit"
                      className="whitespace-nowrap text-[13px] text-brandink/80 transition-colors hover:text-white"
                    >
                      Keluar
                    </button>
                  </form>
                </>
              ) : null}
              {isPm ? (
                <Link
                  href="/meetings/new"
                  className="inline-flex h-9 items-center whitespace-nowrap rounded-lg bg-lime px-3.5 text-sm font-medium text-brand transition-colors hover:bg-lime/90 sm:px-4"
                >
                  Rapat baru
                </Link>
              ) : null}
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-6 pb-24 pt-10 sm:pb-10">{children}</main>
        <footer className="mx-auto hidden max-w-5xl px-6 pb-12 text-xs text-muted sm:block">
          Data demo sintetis. Louis tidak pernah mengirim pesan tanpa persetujuan manusia.
        </footer>
        <BottomNav showMine={viewer.role === 'member'} />
      </body>
    </html>
  );
}
