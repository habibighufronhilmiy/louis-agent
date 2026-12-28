import { describe, expect, it } from 'vitest';
import { managerChoices, peopleSavedMessage, roleLabel } from '@/features/people/view';
import type { Person } from '@/lib/types';

const sample: Person[] = [
  { id: 'p_dinda', name: 'Dinda Pratiwi', email: 'dinda@studio.test', managerId: null, role: 'pm', active: true },
  { id: 'p_rani', name: 'Rani Kusuma', email: 'rani@studio.test', managerId: 'p_dinda', role: 'member', active: true },
  { id: 'p_bagas', name: 'Bagas Nugroho', email: 'bagas@studio.test', managerId: 'p_dinda', role: 'member', active: false },
];

describe('helper tampilan halaman Tim (R2)', () => {
  it('hanya menawarkan anggota aktif selain dirinya sendiri sebagai pilihan atasan', () => {
    expect(managerChoices(sample).map((p) => p.id)).toEqual(['p_dinda', 'p_rani']);
    expect(managerChoices(sample, 'p_rani').map((p) => p.id)).toEqual(['p_dinda']);
  });

  it('memetakan status simpan dan label peran ke bahasa Indonesia', () => {
    expect(peopleSavedMessage('created')).toBe('Anggota ditambahkan.');
    expect(peopleSavedMessage('1')).toBe('Anggota ditambahkan.');
    expect(peopleSavedMessage('updated')).toBe('Data anggota diperbarui.');
    expect(peopleSavedMessage('deactivated')).toBe('Anggota dinonaktifkan.');
    expect(peopleSavedMessage('activated')).toBe('Anggota diaktifkan kembali.');
    expect(peopleSavedMessage(undefined)).toBe('');

    expect(roleLabel('pm')).toBe('PM');
    expect(roleLabel('member')).toBe('Anggota');
  });
});
