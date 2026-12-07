import { promises as fs } from 'node:fs';
import path from 'node:path';
import { defaultSeed } from '../seed';
import type { Db } from '../types';
import type { Store } from './types';

const FILE =
  process.env.LOUIS_DB_FILE || path.join(process.cwd(), '.data', 'db.json');

/** Dipakai saat Supabase tidak dikonfigurasi: lokal, test, dan demo offline. */
export function createFileStore(): Store {
  let cache: Db | null = null;

  async function persist(db: Db): Promise<void> {
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(FILE, `${JSON.stringify(db, null, 2)}\n`, 'utf8');
  }

  return {
    async get() {
      if (cache) return cache;
      try {
        cache = JSON.parse(await fs.readFile(FILE, 'utf8')) as Db;
      } catch {
        cache = defaultSeed();
        await persist(cache);
      }
      return cache;
    },
    save: persist,
    async reset() {
      cache = defaultSeed();
      await persist(cache);
    },
  };
}
