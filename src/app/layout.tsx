import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { IBM_Plex_Mono, IBM_Plex_Sans } from 'next/font/google';
import { logoutAction } from '@/app/actions';
import { BottomNav } from '@/components/bottom-nav';
import { Nav } from '@/components/nav';
import { getSession, type SessionUser } from '@/lib/session';
import { isAuthEnabled } from '@/lib/supabase/auth';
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

export const viewport: Viewport = {
  themeColor: '#0e3b2e',
  viewportFit: 'cover',
};

async function readLayoutSession(): Promise<SessionUser | null> {
  try {
    return await getSession();
  } catch {
    return null;
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const authEnabled = isAuthEnabled();
  const session = await readLayoutSession();
  const hasWorkspace = Boolean(session?.workspaceId);

  return (
    <html lang="id" className={`${sans.variable} ${mono.variable}`}>
      <body>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-lime focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-brand focus:outline-2 focus:outline-offset-2 focus:outline-white"
        >
          Lewati ke konten utama
        </a>
        <header className="bg-brand">
          <div className="mx-auto flex h-14 max-w-5xl items-center gap-4 px-6 sm:h-16 sm:gap-5">
            <Link
              href="/"
              className="flex shrink-0 items-baseline gap-2 text-white focus-visible:outline-lime"
            >
              <span className="text-xl font-semibold tracking-tight">Louis</span>
              <span className="hidden text-xs text-brandink/75 lg:inline">
                tindak lanjut rapat
              </span>
            </Link>
            {hasWorkspace ? (
              <div className="hidden sm:block">
                <Nav role={session?.role ?? null} />
              </div>
            ) : null}
            <div className="ml-auto flex items-center gap-2 sm:gap-3">
              {session ? (
                <>
                  {hasWorkspace ? (
                    <Link
                      href={session.role === 'pm' ? '/settings' : '/tasks/mine'}
                      className="hidden max-w-[140px] truncate text-xs text-brandink/90 transition-colors hover:text-white focus-visible:outline-lime md:inline"
                      title={`${session.name} (${session.role === 'pm' ? 'PM' : 'Anggota'}) — pengaturan`}
                    >
                      {session.name}
                    </Link>
                  ) : (
                    <span className="hidden max-w-[140px] truncate text-xs text-brandink/90 md:inline">
                      {session.email}
                    </span>
                  )}
                  {authEnabled ? (
                    <form action={logoutAction}>
                      <button
                        type="submit"
                        className="inline-flex h-9 items-center rounded-md px-2.5 text-xs font-medium text-brandink/90 transition-colors hover:text-white focus-visible:outline-lime"
                      >
                        Keluar
                      </button>
                    </form>
                  ) : (
                    <Link
                      href="/login"
                      className="inline-flex h-9 items-center rounded-md px-2.5 text-xs font-medium text-brandink/90 transition-colors hover:text-white focus-visible:outline-lime"
                    >
                      Masuk
                    </Link>
                  )}
                  {hasWorkspace ? (
                    <Link
                      href={session.role === 'member' ? '/tasks/mine' : '/meetings/new'}
                      className="inline-flex h-9 items-center whitespace-nowrap rounded-lg bg-lime px-3.5 text-sm font-medium text-brand transition-colors hover:bg-lime/90 focus-visible:outline-white sm:px-4"
                    >
                      {session.role === 'member' ? 'Tugas saya' : 'Rapat baru'}
                    </Link>
                  ) : (
                    <Link
                      href="/onboarding"
                      className="inline-flex h-9 items-center whitespace-nowrap rounded-lg bg-lime px-3.5 text-sm font-medium text-brand transition-colors hover:bg-lime/90 focus-visible:outline-white sm:px-4"
                    >
                      Buat workspace
                    </Link>
                  )}
                </>
              ) : (
                <Link
                  href="/login"
                  className="inline-flex h-9 items-center whitespace-nowrap rounded-lg bg-lime px-3.5 text-sm font-medium text-brand transition-colors hover:bg-lime/90 focus-visible:outline-white sm:px-4"
                >
                  Masuk
                </Link>
              )}
            </div>
          </div>
        </header>
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto max-w-5xl px-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-10 focus:outline-none sm:pb-10"
        >
          {children}
        </main>
        <footer className="mx-auto hidden max-w-5xl px-6 pb-12 text-xs text-muted sm:block">
          Data demo sintetis. Louis tidak pernah mengirim pesan tanpa persetujuan manusia.
        </footer>
        <BottomNav role={session?.role ?? null} />
      </body>
    </html>
  );
}
