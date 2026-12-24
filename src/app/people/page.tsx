import { createPersonAction } from '@/app/actions';
import { PmOnlyNotice } from '@/components/pm-only-notice';
import { SubmitButton } from '@/components/submit-button';
import {
  Empty,
  PageTitle,
  Section,
  SectionHead,
  btnPrimary,
  inputCls,
} from '@/components/ui';
import { isPmSession } from '@/features/auth/guard';
import { getDb } from '@/lib/db';
import { getSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function PeoplePage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; err?: string }>;
}) {
  const { saved, err } = await searchParams;
  const [db, session] = await Promise.all([getDb(), getSession()]);
  const canWrite = isPmSession(session);
  const byId = new Map(db.people.map((person) => [person.id, person]));

  return (
    <div>
      <PageTitle meta="Louis perlu tahu siapa pemilik tugas dan siapa atasannya, supaya pengingat dan eskalasi sampai ke orang yang benar.">
        Tim
      </PageTitle>

      {saved ? (
        <p className="mt-6 border-l-2 border-brand bg-surface px-4 py-3 text-sm">
          Anggota ditambahkan.
        </p>
      ) : null}
      {err ? (
        <p
          role="alert"
          className="mt-6 rounded-md border border-danger/30 bg-flagsoft px-4 py-3 text-sm text-danger"
        >
          {err}
        </p>
      ) : null}

      <Section className="mt-8">
        <SectionHead title={`${db.people.length} orang`} hint="atasan menerima eskalasi" />
        {db.people.length === 0 ? (
          <Empty>Belum ada anggota. Tambahkan satu di bawah.</Empty>
        ) : (
          <ul>
            {db.people.map((person) => (
              <li
                key={person.id}
                className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t border-line/70 py-3"
              >
                <span className="w-full min-w-0 text-[15px] font-medium sm:w-auto sm:flex-1">
                  {person.name}
                </span>
                <span className="w-full font-mono text-[12px] text-muted sm:w-auto">
                  {person.email}
                </span>
                <span className="w-full text-[13px] text-muted sm:w-40 sm:text-right">
                  {person.managerId
                    ? `atasan: ${byId.get(person.managerId)?.name ?? '-'}`
                    : 'tanpa atasan'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section className="mt-10">
        <SectionHead title="Tambah orang" hint="nama, email, dan atasan" />
        {!canWrite ? (
          <PmOnlyNotice action="menambah anggota tim" next="/people" />
        ) : (
        <form action={createPersonAction} className="grid gap-5 py-5 sm:grid-cols-3">
          <label className="block">
            <span className="mb-1.5 block text-[13px] text-muted">Nama</span>
            <input name="name" required maxLength={80} className={`${inputCls} w-full`} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[13px] text-muted">Email</span>
            <input
              name="email"
              type="email"
              required
              maxLength={120}
              className={`${inputCls} w-full font-mono text-[13px]`}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[13px] text-muted">Atasan</span>
            <select name="managerId" className={`${inputCls} w-full`}>
              <option value="">Tanpa atasan</option>
              {db.people.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </select>
          </label>
          <div className="sm:col-span-3">
            <SubmitButton label="Tambah anggota" pendingLabel="Menyimpan..." className={btnPrimary} />
          </div>
        </form>
        )}
      </Section>
    </div>
  );
}
