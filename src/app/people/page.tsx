import Link from 'next/link';
import { createPersonAction, togglePersonAction, updatePersonAction } from '@/app/actions';
import { SubmitButton } from '@/components/submit-button';
import {
  Empty,
  PageTitle,
  Section,
  SectionHead,
  btnPrimary,
  btnSecondary,
  inputCls,
} from '@/components/ui';
import { activePeople } from '@/features/people/service';
import { getViewer } from '@/lib/auth';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

function roleLabel(role: string | undefined): string {
  return role === 'pm' ? 'PM' : 'anggota';
}

export default async function PeoplePage({
  searchParams,
}: {
  searchParams: Promise<{
    saved?: string;
    err?: string;
    invited?: string;
    updated?: string;
    toggled?: string;
  }>;
}) {
  const { saved, err, invited, updated, toggled } = await searchParams;
  const viewer = await getViewer();
  const canManage = viewer.role === 'pm';
  const db = await getDb();
  const byId = new Map(db.people.map((person) => [person.id, person]));
  const selectable = activePeople(db.people);
  const savedMessage = updated
    ? 'Perubahan anggota tersimpan.'
    : toggled
      ? 'Status anggota diperbarui.'
      : invited
        ? 'Anggota ditambahkan. Undangan dikirim ke email.'
        : 'Anggota ditambahkan.';

  return (
    <div>
      <PageTitle meta="Louis perlu tahu siapa pemilik tugas dan siapa atasannya, supaya pengingat dan eskalasi sampai ke orang yang benar.">
        Tim
      </PageTitle>

      {saved && canManage ? (
        <p className="mt-6 border-l-2 border-brand bg-surface px-4 py-3 text-sm">
          {savedMessage}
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
      {viewer.authEnabled && !canManage ? (
        <p className="mt-6 border-l-2 border-line bg-surface px-4 py-3 text-sm text-muted">
          Daftar tim hanya bisa diubah PM.{' '}
          <Link href="/login?next=/people" className="font-medium text-brand hover:underline">
            Masuk sebagai PM
          </Link>
          .
        </p>
      ) : null}

      <Section className="mt-8">
        <SectionHead
          title={`${db.people.length} orang`}
          hint={`${selectable.length} aktif · atasan menerima eskalasi`}
        />
        {db.people.length === 0 ? (
          <Empty>Belum ada anggota. Tambahkan satu di bawah.</Empty>
        ) : (
          <ul>
            {db.people.map((person) => {
              const inactive = person.active === false;
              return (
                <li key={person.id} className="border-t border-line/70 py-3">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span
                      className={`w-full min-w-0 text-[15px] font-medium sm:w-auto sm:flex-1 ${
                        inactive ? 'text-muted line-through' : ''
                      }`}
                    >
                      {person.name}
                    </span>
                    <span className="w-full font-mono text-[12px] text-muted sm:w-auto">
                      {person.email}
                    </span>
                    <span className="w-full text-[13px] text-muted sm:w-44 sm:text-right">
                      {roleLabel(person.role)} ·{' '}
                      {person.managerId
                        ? `atasan: ${byId.get(person.managerId)?.name ?? '-'}`
                        : 'tanpa atasan'}
                      {inactive ? ' · nonaktif' : ''}
                    </span>
                  </div>

                  {canManage ? (
                    <details className="mt-2">
                      <summary className="cursor-pointer text-[13px] font-medium text-brand">
                        Ubah
                      </summary>
                      <form action={updatePersonAction} className="mt-3 grid gap-4 sm:grid-cols-2">
                        <input type="hidden" name="personId" value={person.id} />
                        <label className="block">
                          <span className="mb-1.5 block text-[13px] text-muted">Nama</span>
                          <input
                            name="name"
                            required
                            maxLength={80}
                            defaultValue={person.name}
                            className={`${inputCls} w-full`}
                          />
                        </label>
                        <label className="block">
                          <span className="mb-1.5 block text-[13px] text-muted">Email</span>
                          <input
                            name="email"
                            type="email"
                            required
                            maxLength={120}
                            defaultValue={person.email}
                            className={`${inputCls} w-full font-mono text-[13px]`}
                          />
                        </label>
                        <label className="block">
                          <span className="mb-1.5 block text-[13px] text-muted">Atasan</span>
                          <select
                            name="managerId"
                            defaultValue={person.managerId ?? ''}
                            className={`${inputCls} w-full`}
                          >
                            <option value="">Tanpa atasan</option>
                            {selectable
                              .filter((p) => p.id !== person.id)
                              .map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.name}
                                </option>
                              ))}
                          </select>
                        </label>
                        <label className="block">
                          <span className="mb-1.5 block text-[13px] text-muted">Peran</span>
                          <select
                            name="role"
                            defaultValue={person.role ?? 'member'}
                            className={`${inputCls} w-full`}
                          >
                            <option value="member">Anggota</option>
                            <option value="pm">PM</option>
                          </select>
                        </label>
                        <div className="sm:col-span-2">
                          <SubmitButton
                            label="Simpan perubahan"
                            pendingLabel="Menyimpan..."
                            className={btnPrimary}
                          />
                        </div>
                      </form>
                      <form action={togglePersonAction} className="mt-3">
                        <input type="hidden" name="personId" value={person.id} />
                        <input type="hidden" name="active" value={inactive ? 'true' : 'false'} />
                        <SubmitButton
                          label={inactive ? 'Aktifkan lagi' : 'Nonaktifkan'}
                          pendingLabel="Menyimpan..."
                          className={btnSecondary}
                        />
                      </form>
                    </details>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      {canManage ? (
        <Section className="mt-10">
          <SectionHead
            title="Tambah orang"
            hint="email yang sama dipakai untuk masuk lewat Google atau email/password"
          />
          <form action={createPersonAction} className="grid gap-5 py-5 sm:grid-cols-2">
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
                {selectable.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-muted">Peran</span>
              <select name="role" defaultValue="member" className={`${inputCls} w-full`}>
                <option value="member">Anggota</option>
                <option value="pm">PM</option>
              </select>
            </label>
            <div className="sm:col-span-2">
              <SubmitButton label="Tambah anggota" pendingLabel="Menyimpan..." className={btnPrimary} />
              <p className="mt-2 text-[13px] text-muted">
                Bila email (Brevo) aktif, undangan dikirim ke alamat ini.
              </p>
            </div>
          </form>
        </Section>
      ) : null}
    </div>
  );
}
