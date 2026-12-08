import type { ReactNode } from 'react';

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

export const btnPrimary =
  'inline-flex h-9 items-center justify-center rounded-md bg-brand px-4 text-sm font-medium text-white transition-colors hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-60';

export const btnSecondary =
  'inline-flex h-9 items-center justify-center rounded-md border border-line bg-surface px-3.5 text-sm font-medium text-ink transition-colors hover:border-ink/30 disabled:cursor-not-allowed disabled:opacity-60';

export const inputCls =
  'h-9 rounded-md border border-line bg-surface px-3 text-sm transition-colors hover:border-ink/25';

export function Section({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <section className={cx('border-t border-line', className)}>{children}</section>;
}

export function SectionHead({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-4">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {hint ? <p className="text-[13px] text-muted">{hint}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Initials({ name }: { name: string }) {
  const parts = name.trim().split(/\s+/);
  const letters = `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase();
  return (
    <span
      aria-hidden
      className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-[#dfe3dd] font-mono text-[11px] font-medium text-[#2f3a34]"
    >
      {letters}
    </span>
  );
}

type Tone = 'neutral' | 'flag' | 'danger' | 'today';

const TONE: Record<Tone, string> = {
  neutral: 'text-muted',
  flag: 'text-flag',
  danger: 'text-danger',
  today: 'text-today',
};

export function StatusText({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cx('text-[13px] font-medium', TONE[tone])}>{children}</span>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-8 text-sm text-muted">{children}</p>;
}

export function PageTitle({
  children,
  meta,
}: {
  children: ReactNode;
  meta?: ReactNode;
}) {
  return (
    <header className="max-w-2xl">
      <h1 className="text-[34px] font-semibold leading-[1.15] tracking-[-0.01em] text-balance">
        {children}
      </h1>
      {meta ? <div className="mt-3 text-[15px] leading-relaxed text-muted">{meta}</div> : null}
    </header>
  );
}
