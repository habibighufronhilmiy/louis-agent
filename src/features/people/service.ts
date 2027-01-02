import { mutate } from '@/lib/db';
import { newId, nowIso } from '@/lib/ids';
import { DEFAULT_WORKSPACE_ID } from '@/lib/tenancy';
import type { Person, PersonRole } from '@/lib/types';

export type InviteStatus = 'sent' | 'failed' | 'skipped' | 'none';

export type PersonInput = {
  name: string;
  email: string;
  managerId: string;
  role?: PersonRole;
};

export type PersonResult = { ok: true; id: string } | { ok: false; error: string };

export function activePeople(people: Person[]): Person[] {
  return people.filter((p) => p.active);
}

function normalizeInput(input: PersonInput):
  | { ok: true; name: string; email: string; role: PersonRole }
  | { ok: false; error: string } {
  const name = input.name.trim().slice(0, 80);
  const email = input.email.trim().toLowerCase().slice(0, 120);
  if (name.length < 2) return { ok: false, error: 'Nama minimal 2 karakter' };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return { ok: false, error: 'Email tidak valid' };
  }
  const role: PersonRole = input.role === 'pm' ? 'pm' : 'member';
  if (input.role !== undefined && input.role !== 'pm' && input.role !== 'member') {
    return { ok: false, error: 'Peran tidak valid' };
  }
  return { ok: true, name, email, role };
}

function hasOtherActivePm(people: Person[], excludeId: string): boolean {
  return people.some((p) => p.id !== excludeId && p.active && p.role === 'pm');
}

function wouldCreateManagerCycle(personId: string, managerId: string, people: Person[]): boolean {
  const visited = new Set<string>([personId]);
  let current: string | null = managerId;
  while (current) {
    if (visited.has(current)) return true;
    visited.add(current);
    const parent = people.find((p) => p.id === current);
    current = parent?.managerId ?? null;
  }
  return false;
}

/** Tanpa kelola anggota, tim lain tidak bisa memakai Louis sama sekali. */
export async function createPerson(
  input: PersonInput,
  workspaceId: string = DEFAULT_WORKSPACE_ID
): Promise<PersonResult> {
  const parsed = normalizeInput(input);
  if (!parsed.ok) return parsed;

  return mutate((db) => {
    if (db.people.some((p) => p.email.toLowerCase() === parsed.email)) {
      return { ok: false as const, error: 'Email ini sudah terdaftar' };
    }
    if (input.managerId) {
      const manager = db.people.find((p) => p.id === input.managerId && p.active);
      if (!manager) return { ok: false as const, error: 'Atasan tidak dikenal atau nonaktif' };
    }

    const person: Person = {
      id: newId('p'),
      name: parsed.name,
      email: parsed.email,
      managerId: input.managerId || null,
      role: parsed.role,
      active: true,
      workspaceId,
    };
    db.people.push(person);
    return { ok: true as const, id: person.id };
  }, workspaceId);
}

export async function updatePerson(
  id: string,
  input: PersonInput,
  workspaceId: string = DEFAULT_WORKSPACE_ID
): Promise<PersonResult> {
  const parsed = normalizeInput(input);
  if (!parsed.ok) return parsed;

  return mutate((db) => {
    const person = db.people.find((p) => p.id === id);
    if (!person) return { ok: false as const, error: 'Anggota tidak ditemukan' };

    if (db.people.some((p) => p.id !== id && p.email.toLowerCase() === parsed.email)) {
      return { ok: false as const, error: 'Email ini sudah dipakai anggota lain' };
    }

    if (person.active && person.role === 'pm' && parsed.role !== 'pm') {
      if (!hasOtherActivePm(db.people, id)) {
        return { ok: false as const, error: 'Minimal harus ada satu PM aktif' };
      }
    }

    if (input.managerId) {
      const manager = db.people.find((p) => p.id === input.managerId && p.active);
      if (!manager) return { ok: false as const, error: 'Atasan tidak dikenal atau nonaktif' };
      if (wouldCreateManagerCycle(id, input.managerId, db.people)) {
        return { ok: false as const, error: 'Penunjukan atasan ini membentuk lingkaran' };
      }
    }

    person.name = parsed.name;
    person.email = parsed.email;
    person.managerId = input.managerId || null;
    person.role = parsed.role;
    return { ok: true as const, id: person.id };
  }, workspaceId);
}

export async function setPersonActive(
  id: string,
  active: boolean,
  workspaceId: string = DEFAULT_WORKSPACE_ID
): Promise<PersonResult> {
  return mutate((db) => {
    const person = db.people.find((p) => p.id === id);
    if (!person) return { ok: false as const, error: 'Anggota tidak ditemukan' };

    if (!active && person.active && person.role === 'pm' && !hasOtherActivePm(db.people, id)) {
      return { ok: false as const, error: 'Tidak bisa menonaktifkan PM aktif terakhir' };
    }

    person.active = active;
    return { ok: true as const, id: person.id };
  }, workspaceId);
}

export async function setInviteStatus(
  id: string,
  status: InviteStatus,
  workspaceId: string = DEFAULT_WORKSPACE_ID
): Promise<PersonResult> {
  return mutate((db) => {
    const person = db.people.find((p) => p.id === id);
    if (!person) return { ok: false as const, error: 'Anggota tidak ditemukan' };
    person.inviteStatus = status;
    person.invitedAt = status === 'none' ? null : nowIso();
    return { ok: true as const, id: person.id };
  }, workspaceId);
}
