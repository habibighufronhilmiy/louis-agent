'use client';

import { useState, type ReactNode } from 'react';
import { LOW_CONFIDENCE_ERROR } from '@/features/meetings/gate1';

const CONFIRM_PREFIX = 'confirm_';
const KEEP_PREFIX = 'keep_';

/**
 * Form gerbang 1. Server action tetap sumber kebenaran; ini hanya mencegah
 * form terkirim lalu ditolak, supaya suntingan judul/pemilik tidak hilang
 * (`docs/08`: form tetap terisi setelah galat validasi).
 */
export function Gate1Form({
  action,
  children,
}: {
  action: (formData: FormData) => void | Promise<void>;
  children: ReactNode;
}) {
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    const form = event.currentTarget;
    const formData = new FormData(form);
    const missed = Array.from(form.elements).filter(
      (element): element is HTMLInputElement =>
        element instanceof HTMLInputElement &&
        element.type === 'checkbox' &&
        element.name.startsWith(CONFIRM_PREFIX) &&
        // Kotak periksa hanya wajib untuk usulan yang ikut disimpan.
        formData.get(`${KEEP_PREFIX}${element.name.slice(CONFIRM_PREFIX.length)}`) === 'on' &&
        !element.checked
    );

    if (missed.length === 0) {
      setError(null);
      return;
    }

    event.preventDefault();
    setError(LOW_CONFIDENCE_ERROR);
    missed[0].focus();
  }

  return (
    <form action={action} onSubmit={handleSubmit}>
      {children}
      {error ? (
        <p
          role="alert"
          className="mx-5 mt-4 rounded-md border border-warn/25 bg-warn-soft px-3 py-2 text-sm text-warn"
        >
          {error}
        </p>
      ) : null}
    </form>
  );
}