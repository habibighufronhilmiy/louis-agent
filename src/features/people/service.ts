import { mutate } from '@/lib/db';
import { newId } from '@/lib/ids';
import type { Person } from '@/lib/types';

export type PersonInput = {
  name: string;
  email: string;
  managerId: string;
};

export type PersonResult = { ok: true; id: string } | { ok: false; error: string };

/** Tanpa kelola anggota, tim lain tidak bisa memakai Louis sama sekali. */
export async function createPerson(input: PersonInput): Promise<PersonResult> {
  const name = input.name.trim().slice(0, 80);
  const email = input.email.trim().toLowerCase().slice(0, 120);
  if (name.length < 2) return { ok: false, error: 'Nama minimal 2 karakter' };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return { ok: false, error: 'Email tidak valid' };
  }

  return mutate((db) => {
    if (db.people.some((p) => p.email.toLowerCase() === email)) {
      return { ok: false as const, error: 'Email ini sudah terdaftar' };
    }
    if (input.managerId && !db.people.some((p) => p.id === input.managerId)) {
      return { ok: false as const, error: 'Atasan tidak dikenal' };
    }

    const person: Person = {
      id: newId('p'),
      name,
      email,
      managerId: input.managerId || null,
      role: 'member',
      active: true,
    };
    db.people.push(person);
    return { ok: true as const, id: person.id };
  });
}
