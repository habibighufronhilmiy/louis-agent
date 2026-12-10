import { createFileStore } from './db/file-store';
import { createSupabaseStore } from './db/supabase-store';
import type { Store } from './db/types';
import type { Db } from './types';

/**
 * Satu-satunya pintu penyimpanan. Fitur tidak boleh tahu backend apa yang
 * dipakai: Supabase bila env tersedia, berkas JSON bila tidak.
 *
 * `LOUIS_STORE=file` memaksa JSON walau kredensial Supabase ada, supaya
 * pengujian lokal tidak menyentuh database produksi.
 */
const useSupabase =
  process.env.LOUIS_STORE !== 'file' &&
  Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

const store: Store = useSupabase ? createSupabaseStore() : createFileStore();

let queue: Promise<unknown> = Promise.resolve();

export function usingSupabase(): boolean {
  return useSupabase;
}

export async function getDb(): Promise<Db> {
  return store.get();
}

/** Semua tulisan diserialkan dalam satu proses. */
export async function mutate<T>(fn: (db: Db) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const db = await store.get();
    const result = await fn(db);
    await store.save(db);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

export async function resetDb(): Promise<void> {
  await store.reset();
}
