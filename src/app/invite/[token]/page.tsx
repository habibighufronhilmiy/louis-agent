import Link from 'next/link';
import { redirect } from 'next/navigation';
import { logoutAction } from '@/app/actions';
import { SubmitButton } from '@/components/submit-button';
import { PageTitle, Section, btnPrimary, btnSecondary } from '@/components/ui';
import { getDb } from '@/lib/db';
import { getSession } from '@/lib/session';
import { workspaceIdOf } from '@/lib/tenancy';
import { verifyInviteToken } from '@/lib/token';

export const dynamic = 'force-dynamic';

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token: rawToken } = await params;
  const token = rawToken.length > 160 ? rawToken : decodeURIComponent(rawToken);
  const verified = verifyInviteToken(token);

  if (!verified) {
    return (
      <div className="mx-auto max-w-md py-8">
        <p className="font-mono text-[12px] text-muted">Louis, undangan tim</p>
        <h1 className="mt-3 text-2xl font-semibold">Undangan tidak valid</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Tautan undangan ini rusak atau sudah tidak berlaku. Minta PM mengirim ulang undangan.
        </p>
      </div>
    );
  }

  const db = await getDb();
  const person = db.people.find((p) => p.id === verified.personId);
  const workspace = person
    ? (db.workspaces ?? []).find((w) => w.id === workspaceIdOf(person))
    : undefined;
  const session = await getSession();

  if (!person || !person.active) {
    return (
      <div className="mx-auto max-w-md py-8">
        <p className="font-mono text-[12px] text-muted">Louis, undangan tim</p>
        <h1 className="mt-3 text-2xl font-semibold">Undangan tidak berlaku</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Anggota ini sudah tidak aktif atau sudah dihapus dari tim. Hubungi PM kamu.
        </p>
      </div>
    );
  }

  if (session?.email && session.email.toLowerCase() === person.email.toLowerCase()) {
    redirect(person.role === 'pm' ? '/' : '/tasks/mine');
  }

  const next = `/invite/${token}`;
  const accountMismatch = Boolean(session?.email && session.email.toLowerCase() !== person.email.toLowerCase());

  return (
    <div className="mx-auto max-w-md">
      <p className="font-mono text-[12px] text-muted">Louis, undangan tim</p>
      <div className="mt-3">
        <PageTitle meta={`${person.name} diundang ke workspace ${workspace?.name ?? 'Louis'} sebagai ${person.role === 'pm' ? 'PM' : 'anggota'}.`}>
          Kamu diundang ke {workspace?.name ?? 'tim'}.
        </PageTitle>
      </div>

      <p className="mt-4 font-mono text-[13px] text-muted">{person.email}</p>

      {accountMismatch ? (
        <div className="mt-6 border-l-2 border-danger bg-surface px-4 py-3 text-sm text-danger">
          <p>
            Kamu sedang masuk sebagai <span className="font-mono">{session?.email}</span>, sedangkan undangan ini
            untuk <span className="font-mono">{person.email}</span>.
          </p>
          <form action={logoutAction} className="mt-3">
            <SubmitButton label="Keluar & pakai akun yang benar" pendingLabel="Keluar..." className={btnSecondary} />
          </form>
        </div>
      ) : (
        <Section className="mt-8">
          <div className="flex flex-col gap-3 py-5">
            <Link
              href={`/login?next=${encodeURIComponent(next)}&email=${encodeURIComponent(person.email)}`}
              className={`${btnPrimary} min-h-11 w-full`}
            >
              Masuk dengan email yang diundang
            </Link>
            <Link
              href={`/register?next=${encodeURIComponent(next)}&email=${encodeURIComponent(person.email)}&name=${encodeURIComponent(person.name)}`}
              className={`${btnSecondary} min-h-11 w-full`}
            >
              Daftar akun baru
            </Link>
            <p className="text-[13px] leading-relaxed text-muted">
              Gunakan Google atau email/password dengan alamat <strong>{person.email}</strong> supaya
              undangan ini terhubung ke akunmu.
            </p>
          </div>
        </Section>
      )}
    </div>
  );
}
