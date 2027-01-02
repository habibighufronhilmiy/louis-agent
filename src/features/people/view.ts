import { activePeople } from '@/features/people/service';
import type { Person, PersonRole } from '@/lib/types';

export function peopleSavedMessage(saved: string | undefined): string {
  if (!saved) return '';
  if (saved === 'updated') return 'Data anggota diperbarui.';
  if (saved === 'deactivated') return 'Anggota dinonaktifkan.';
  if (saved === 'activated') return 'Anggota diaktifkan kembali.';
  return 'Anggota ditambahkan.';
}

export function managerChoices(people: Person[], excludeId?: string): Person[] {
  return activePeople(people).filter((person) => person.id !== excludeId);
}

export function roleLabel(role: PersonRole): string {
  return role === 'pm' ? 'PM' : 'Anggota';
}
