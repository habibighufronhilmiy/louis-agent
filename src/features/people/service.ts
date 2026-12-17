import { mutate } from '@/lib/db';
import { newId } from '@/lib/ids';
import type { Person } from '@/lib/types';

export type PersonRole = 'pm' | 'member';

export type PersonInput = {
  name: string;
  email: string;
  managerId: string;
  role?: PersonRole;
};

export type PersonUpdateInput = {
  name: string;
  email: string;
  managerId: string;
  role: PersonRole;
};

export type PersonResult = { ok: true; id: string } | { ok: false; error: string };

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function normalizeRole(value: string | undefined): PersonRole {
  return value === 'pm' ? 'pm' : 'member';
}

/** Menolak atasan yang membentuk lingkaran (A -> B -> A). */
function createsCycle(people: Person[], id: string, managerId: string): boolean {
  let current: string | null = managerId;
  const seen = new Set<string>();
  while (current) {
    if (current === id) return true;
    if (seen.has(current)) return true;
    seen.add(current);
    current = people.find((p) => p.id === current)?.managerId ?? null;
  }
  return false;
}

/** Tanpa kelola anggota, tim lain tidak bisa memakai Louis sama sekali. */
export async function createPerson(input: PersonInput): Promise<PersonResult> {
  const name = input.name.trim().slice(0, 80);
  const email = input.email.trim().toLowerCase().slice(0, 120);
  if (name.length < 2) return { ok: false, error: 'Nama minimal 2 karakter' };
  if (!EMAIL_RE.test(email)) {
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
      role: normalizeRole(input.role),
      active: true,
    };
    db.people.push(person);
    return { ok: true as const, id: person.id };
  });
}

export async function updatePerson(
  id: string,
  input: PersonUpdateInput
): Promise<{ ok: true } | { ok: false; error: string }> {
  const name = input.name.trim().slice(0, 80);
  const email = input.email.trim().toLowerCase().slice(0, 120);
  if (name.length < 2) return { ok: false, error: 'Nama minimal 2 karakter' };
  if (!EMAIL_RE.test(email)) return { ok: false, error: 'Email tidak valid' };

  return mutate((db) => {
    const person = db.people.find((p) => p.id === id);
    if (!person) return { ok: false as const, error: 'Anggota tidak ditemukan' };
    if (db.people.some((p) => p.id !== id && p.email.toLowerCase() === email)) {
      return { ok: false as const, error: 'Email ini sudah dipakai anggota lain' };
    }
    const managerId = input.managerId || null;
    if (managerId) {
      if (managerId === id) {
        return { ok: false as const, error: 'Anggota tidak bisa menjadi atasan dirinya sendiri' };
      }
      if (!db.people.some((p) => p.id === managerId)) {
        return { ok: false as const, error: 'Atasan tidak dikenal' };
      }
      if (createsCycle(db.people, id, managerId)) {
        return { ok: false as const, error: 'Atasan membentuk lingkaran' };
      }
    }
    if (person.role === 'pm' && input.role !== 'pm' && person.active !== false) {
      const otherActivePm = db.people.some(
        (p) => p.id !== id && p.active !== false && p.role === 'pm'
      );
      if (!otherActivePm) {
        return { ok: false as const, error: 'Minimal harus ada satu PM aktif' };
      }
    }

    person.name = name;
    person.email = email;
    person.managerId = managerId;
    person.role = input.role;
    return { ok: true as const };
  });
}

export async function setPersonActive(
  id: string,
  active: boolean
): Promise<{ ok: true } | { ok: false; error: string }> {
  return mutate((db) => {
    const person = db.people.find((p) => p.id === id);
    if (!person) return { ok: false as const, error: 'Anggota tidak ditemukan' };
    if (!active && person.active !== false && person.role === 'pm') {
      const otherActivePm = db.people.some(
        (p) => p.id !== id && p.active !== false && p.role === 'pm'
      );
      if (!otherActivePm) {
        return { ok: false as const, error: 'Minimal harus ada satu PM aktif' };
      }
    }
    person.active = active;
    return { ok: true as const };
  });
}

/** Daftar orang yang masih aktif untuk pilihan pemilik/atasan. */
export function activePeople(people: Person[]): Person[] {
  return people.filter((p) => p.active !== false);
}
