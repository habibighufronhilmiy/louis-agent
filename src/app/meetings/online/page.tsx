import Link from 'next/link';
import { createOnlineMeetingAction } from '@/app/actions';
import { SubmitButton } from '@/components/submit-button';
import { PageTitle, Section, SectionHead, btnPrimary, btnSecondary, inputCls } from '@/components/ui';
import { getDb } from '@/lib/db';
import { today } from '@/lib/date';
import { requirePagePm } from '@/lib/guards';
import { DEFAULT_WORKSPACE_ID } from '@/lib/tenancy';

export const dynamic = 'force-dynamic';

export default async function OnlineMeetingPage({
  searchParams,
}: {
  searchParams: Promise<{ err?: string }>;
}) {
  const params = await searchParams;
  const session = await requirePagePm('/meetings/online');
  const canWrite = true;
  const db = await getDb(session.workspaceId ?? DEFAULT_WORKSPACE_ID);
  const people = db.people.filter((p) => p.active);
  const dateDefault = today();

  return (
    <div>
      <Link href="/" className="text-[13px] text-muted transition-colors hover:text-brand">
        Kembali ke dasbor
      </Link>

      <div className="mt-4">
        <PageTitle meta="Buat ruang video online dan kirim undangan berisi tautan + berkas kalender ke peserta. Louis memakai ruang Jitsi Meet publik, jadi siapa pun yang punya tautan bisa bergabung.">
          Rapat online, tautan dan undangan beres.
        </PageTitle>
      </div>

      {params.err ? (
        <p
          role="alert"
          className="mt-6 rounded-md border border-danger/30 bg-flagsoft px-4 py-3 text-sm text-danger"
        >
          {params.err}
        </p>
      ) : null}

      {!canWrite ? (
        <p className="mt-6 border-l-2 border-line bg-surface px-4 py-3 text-sm text-muted">
          Membuat rapat online hanya untuk PM.{' '}
          <Link href="/login?next=/meetings/online" className="font-medium text-brand hover:underline">
            Masuk sebagai PM
          </Link>
          .
        </p>
      ) : (
        <Section className="mt-8">
          <SectionHead title="Jadwal & peserta" hint="waktu dalam WIB" />
          <form action={createOnlineMeetingAction} className="space-y-5 py-5">
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-muted">Judul rapat</span>
              <input
                name="title"
                required
                minLength={2}
                maxLength={120}
                placeholder="Weekly klien Nusa Retail"
                className={`${inputCls} w-full`}
              />
            </label>

            <div className="grid gap-5 sm:grid-cols-3">
              <label className="block">
                <span className="mb-1.5 block text-[13px] text-muted">Tanggal</span>
                <input
                  type="date"
                  name="date"
                  required
                  defaultValue={dateDefault}
                  className={`${inputCls} w-full font-mono text-[13px]`}
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[13px] text-muted">Jam mulai (WIB)</span>
                <input
                  type="time"
                  name="startTime"
                  required
                  defaultValue="10:00"
                  className={`${inputCls} w-full font-mono text-[13px]`}
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[13px] text-muted">Durasi</span>
                <select name="durationMinutes" defaultValue="60" className={`${inputCls} w-full`}>
                  <option value="30">30 menit</option>
                  <option value="60">60 menit</option>
                  <option value="90">90 menit</option>
                  <option value="120">120 menit</option>
                </select>
              </label>
            </div>

            <fieldset>
              <legend className="mb-1.5 block text-[13px] text-muted">
                Peserta yang diundang lewat email
              </legend>
              {people.length === 0 ? (
                <p className="text-[13px] text-muted">
                  Belum ada anggota aktif di halaman Tim. Rapat tetap bisa dibuat dan tautannya
                  dibagikan manual.
                </p>
              ) : (
                <ul className="grid gap-2 sm:grid-cols-2">
                  {people.map((person) => (
                    <li key={person.id}>
                      <label className="flex min-h-11 items-center gap-2 rounded-md border border-line bg-surface px-3 py-2 text-sm">
                        <input
                          type="checkbox"
                          name="attendees"
                          value={person.id}
                          className="size-4 accent-[#0e3b2e]"
                        />
                        <span className="min-w-0">
                          <span className="block font-medium">{person.name}</span>
                          <span className="block truncate font-mono text-[12px] text-muted">
                            {person.email}
                          </span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-2 text-[13px] leading-relaxed text-muted">
                Undangan dikirim lewat Brevo bila <code className="font-mono text-[12px]">BREVO_API_KEY</code>{' '}
                aktif. Tanpa kunci itu, tautan tetap bisa dibagikan manual dari halaman rapat.
              </p>
            </fieldset>

            <div className="flex flex-wrap items-center gap-4">
              <SubmitButton
                label="Buat ruang & kirim undangan"
                pendingLabel="Membuat ruang..."
                className={btnPrimary}
              />
              <Link href="/meetings/new" className={btnSecondary}>
                Tempel transkrip saja
              </Link>
            </div>
          </form>
        </Section>
      )}
    </div>
  );
}
