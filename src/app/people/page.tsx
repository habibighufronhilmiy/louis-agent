import Link from 'next/link';
import {
  createPersonAction,
  setPersonActiveAction,
  updatePersonAction,
} from '@/app/actions';
import { PmOnlyNotice } from '@/components/pm-only-notice';
import { SubmitButton } from '@/components/submit-button';
import {
  Empty,
  Initials,
  PageTitle,
  Section,
  SectionHead,
  StatusText,
  btnPrimary,
  btnSecondary,
  cx,
  inputCls,
} from '@/components/ui';
import { activePeople } from '@/features/people/service';
import { managerChoices, peopleSavedMessage, roleLabel } from '@/features/people/view';
import { getDb } from '@/lib/db';
import { requirePagePm } from '@/lib/guards';
import { DEFAULT_WORKSPACE_ID } from '@/lib/tenancy';

export const dynamic = 'force-dynamic';

export default async function PeoplePage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; err?: string }>;
}) {
  const { saved, err } = await searchParams;
  const session = await requirePagePm('/people');
  const db = await getDb(session.workspaceId ?? DEFAULT_WORKSPACE_ID);
  const canWrite = true;
  const byId = new Map(db.people.map((person) => [person.id, person]));
  const activeList = activePeople(db.people);
  const inactiveCount = db.people.length - activeList.length;
  const savedNotice = peopleSavedMessage(saved);

  return (
    <div>
      <PageTitle meta="Louis perlu tahu siapa pemilik tugas, perannya, dan siapa atasannya, supaya pengingat dan eskalasi sampai ke orang yang benar.">
        Tim
      </PageTitle>
      <p className="mt-3 text-[13px]">
        <Link href="/settings" className="font-medium text-brand hover:underline">
          Pengaturan workspace
        </Link>
      </p>

      {savedNotice ? (
        <p role="status" className="mt-6 border-l-2 border-brand bg-surface px-4 py-3 text-sm">
          {savedNotice}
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
        <SectionHead
          title={`${activeList.length} aktif`}
          hint={
            inactiveCount > 0
              ? `${inactiveCount} nonaktif, atasan menerima eskalasi`
              : 'atasan menerima eskalasi'
          }
        />
        {db.people.length === 0 ? (
          <Empty>Belum ada anggota. Tambahkan satu di bawah.</Empty>
        ) : (
          <ul>
            {db.people.map((person) => {
              const manager = person.managerId ? byId.get(person.managerId) : undefined;
              const managers = managerChoices(db.people, person.id);
              const inactive = !person.active;

              return (
                <li
                  key={person.id}
                  className={cx('border-t border-line/70 py-3.5', inactive && 'opacity-75')}
                >
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <Initials name={person.name} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                        <span
                          className={cx(
                            'text-[15px] font-medium',
                            inactive && 'text-muted line-through'
                          )}
                        >
                          {person.name}
                        </span>
                        <span className="font-mono text-[12px] text-muted">
                          {roleLabel(person.role)}
                        </span>
                        {inactive ? <StatusText tone="danger">nonaktif</StatusText> : null}
                        {person.inviteStatus === 'sent' ? (
                          <span title={person.invitedAt ?? undefined}>
                            <StatusText tone="today">undangan terkirim</StatusText>
                          </span>
                        ) : person.inviteStatus === 'failed' ? (
                          <StatusText tone="danger">undangan gagal</StatusText>
                        ) : person.inviteStatus === 'skipped' ? (
                          <StatusText tone="neutral">undangan belum dikirim</StatusText>
                        ) : null}
                      </div>
                      <p className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] text-muted">
                        <span className="font-mono text-[12px]">{person.email}</span>
                        <span>
                          {manager
                            ? `atasan: ${manager.name}${manager.active ? '' : ' (nonaktif)'}`
                            : 'tanpa atasan'}
                        </span>
                      </p>
                    </div>

                    {canWrite ? (
                      <form action={setPersonActiveAction} className="shrink-0">
                        <input type="hidden" name="personId" value={person.id} />
                        <input type="hidden" name="active" value={person.active ? 'false' : 'true'} />
                        <SubmitButton
                          label={person.active ? 'Nonaktifkan' : 'Aktifkan'}
                          pendingLabel="Memperbarui..."
                          className={cx(btnSecondary, 'min-h-11')}
                        />
                      </form>
                    ) : null}
                  </div>

                  {canWrite ? (
                    <details className="mt-2 pl-9">
                      <summary
                        aria-label={`Ubah ${person.name}`}
                        className="inline-flex min-h-11 items-center text-[13px] font-medium text-brand hover:underline"
                      >
                        Ubah
                      </summary>
                      <form
                        action={updatePersonAction}
                        className="mt-2 grid gap-4 rounded-md border border-line bg-surface p-4 sm:grid-cols-2"
                      >
                        <input type="hidden" name="personId" value={person.id} />
                        <label className="block">
                          <span className="mb-1.5 block text-[13px] text-muted">Nama</span>
                          <input
                            name="name"
                            required
                            maxLength={80}
                            defaultValue={person.name}
                            className={cx(inputCls, 'min-h-11 w-full')}
                          />
                        </label>
                        <label className="block">
                          <span className="mb-1.5 block text-[13px] text-muted">Email</span>
                          <input
                            name="email"
                            type="email"
                            inputMode="email"
                            required
                            maxLength={120}
                            defaultValue={person.email}
                            className={cx(inputCls, 'min-h-11 w-full font-mono text-[13px]')}
                          />
                        </label>
                        <label className="block">
                          <span className="mb-1.5 block text-[13px] text-muted">Atasan</span>
                          <select
                            name="managerId"
                            defaultValue={person.managerId ?? ''}
                            className={cx(inputCls, 'min-h-11 w-full')}
                          >
                            <option value="">Tanpa atasan</option>
                            {managers.map((candidate) => (
                              <option key={candidate.id} value={candidate.id}>
                                {candidate.name}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="block">
                          <span className="mb-1.5 block text-[13px] text-muted">Peran</span>
                          <select
                            name="role"
                            defaultValue={person.role}
                            className={cx(inputCls, 'min-h-11 w-full')}
                          >
                            <option value="member">Anggota</option>
                            <option value="pm">PM</option>
                          </select>
                        </label>
                        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                          <SubmitButton
                            label="Simpan perubahan"
                            pendingLabel="Menyimpan..."
                            className={cx(btnPrimary, 'min-h-11')}
                          />
                          <p className="text-[12px] text-muted">
                            Pilihan atasan hanya menampilkan anggota aktif. Minimal satu PM aktif
                            harus tetap tersedia.
                          </p>
                        </div>
                      </form>
                    </details>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <Section className="mt-10">
        <SectionHead title="Tambah orang" hint="nama, email, atasan aktif, dan peran" />
        {!canWrite ? (
          <PmOnlyNotice action="menambah atau mengubah anggota tim" next="/people" />
        ) : (
          <form action={createPersonAction} className="grid gap-5 py-5 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-muted">Nama</span>
              <input
                name="name"
                required
                maxLength={80}
                placeholder="Nadia Putri"
                className={cx(inputCls, 'min-h-11 w-full')}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-muted">Email</span>
              <input
                name="email"
                type="email"
                inputMode="email"
                required
                maxLength={120}
                placeholder="nadia@studio.test"
                className={cx(inputCls, 'min-h-11 w-full font-mono text-[13px]')}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-muted">Atasan</span>
              <select name="managerId" className={cx(inputCls, 'min-h-11 w-full')}>
                <option value="">Tanpa atasan</option>
                {activeList.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-muted">Peran</span>
              <select name="role" defaultValue="member" className={cx(inputCls, 'min-h-11 w-full')}>
                <option value="member">Anggota</option>
                <option value="pm">PM</option>
              </select>
            </label>
            <div className="space-y-3 sm:col-span-2">
              <p className="border-l-2 border-line bg-surface px-3.5 py-2.5 text-[13px] leading-relaxed text-muted">
                Info undangan email: menyimpan anggota di sini belum mengirim email undangan
                otomatis. Minta anggota masuk memakai alamat email yang sama lewat Google atau
                daftar di <span className="font-mono text-ink">/register</span> agar perannya
                langsung terhubung; untuk tugas terbuka, tautan bertoken tetap bisa dibagikan
                langsung.
              </p>
              <SubmitButton
                label="Tambah anggota"
                pendingLabel="Menyimpan..."
                className={cx(btnPrimary, 'min-h-11')}
              />
            </div>
          </form>
        )}
      </Section>
    </div>
  );
}
