import { promises as fs } from 'node:fs';
import path from 'node:path';
import { defaultSeed } from './seed';
import type { Db } from './types';

const FILE =
  process.env.LOUIS_DB_FILE || path.join(process.cwd(), '.data', 'db.json');

type Cache = { db: Db | null };
const globalCache = globalThis as typeof globalThis & { __louisCache?: Cache };
const cache: Cache = (globalCache.__louisCache ??= { db: null });

let queue: Promise<unknown> = Promise.resolve();

async function load(): Promise<Db> {
  if (cache.db) return cache.db;
  try {
    const raw = await fs.readFile(FILE, 'utf8');
    cache.db = JSON.parse(raw) as Db;
  } catch {
    cache.db = defaultSeed();
    await persist(cache.db);
  }
  return cache.db;
}

async function persist(db: Db): Promise<void> {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, `${JSON.stringify(db, null, 2)}\n`, 'utf8');
}

/** Baca tanpa menulis. Aman dipanggil dari server component. */
export async function getDb(): Promise<Db> {
  return load();
}

/** Semua tulisan diserialkan supaya dua request tidak saling menimpa. */
export async function mutate<T>(fn: (db: Db) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const db = await load();
    const result = await fn(db);
    await persist(db);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

/** Dipakai scripts/seed.mjs lewat route /api/dev/reset kalau perlu. */
export async function resetDb(): Promise<void> {
  cache.db = defaultSeed();
  await persist(cache.db);
}
