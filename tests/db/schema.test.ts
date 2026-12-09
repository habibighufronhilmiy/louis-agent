import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { EVENT_TYPES } from '@/lib/types';

const migration = readFileSync(
  path.join(process.cwd(), 'supabase', 'migrations', '0001_init.sql'),
  'utf8'
);

describe('events.type constraint', () => {
  it('matches EVENT_TYPES in every check list', () => {
    const lists = [...migration.matchAll(/check \(\s*type in \(([^)]*)\)\s*\)/g)].map(
      (match) => match[1]
    );

    expect(lists.length).toBeGreaterThan(0);
    for (const list of lists) {
      const types = [...list.matchAll(/'([^']+)'/g)].map((match) => match[1]);
      expect(new Set(types)).toEqual(new Set(EVENT_TYPES));
    }
  });

  it('adds the constraint to databases created before it existed', () => {
    expect(migration).toContain('alter table events add constraint events_type_check check');
    expect(migration).toContain("conrelid = 'events'::regclass");
  });
});
