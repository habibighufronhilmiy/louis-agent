'use client';

import type { ReactNode } from 'react';
import { useFormStatus } from 'react-dom';
import { cx } from '@/components/ui';

/**
 * Tombol yang memakai `useFormStatus`, jadi teks berubah dan tombol nonaktif
 * selama server action berjalan (`docs/08`: keadaan memuat).
 */
export function SubmitButton({
  label,
  pendingLabel,
  icon,
  name,
  value,
  className,
}: {
  label: string;
  pendingLabel: string;
  icon?: ReactNode;
  name?: string;
  value?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      aria-busy={pending}
      className={cx(className, pending && 'cursor-not-allowed opacity-60')}
    >
      {!pending ? icon : null}
      {pending ? pendingLabel : label}
    </button>
  );
}
