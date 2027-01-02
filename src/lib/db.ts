import { createFileStore } from './db/file-store';
import { createSupabaseStore } from './db/supabase-store';
import type { Store } from './db/types';
import { mergeScoped, scopeDb } from './tenancy';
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

/**
 * Tanpa `workspaceId`: snapshot penuh (dipakai auth, cron, token publik).
 * Dengan `workspaceId`: hanya data workspace itu.
 */
export async function getDb(workspaceId?: string): Promise<Db> {
  const raw = await store.get();
  return workspaceId ? scopeDb(raw, workspaceId) : raw;
}

/**
 * Semua tulisan diserialkan dalam satu proses. Bila `workspaceId` diberikan,
 * callback hanya melihat data workspace itu dan perubahannya digabung kembali
 * ke snapshot penuh tanpa menghapus workspace lain.
 */
export async function mutate<T>(
  fn: (db: Db) => T | Promise<T>,
  workspaceId?: string
): Promise<T> {
  const run = queue.then(async () => {
    if (!workspaceId) {
      const db = await store.get();
      const result = await fn(db);
      await store.save(db);
      return result;
    }
    const raw = await store.get();
    const scoped = scopeDb(raw, workspaceId);
    const result = await fn(scoped);
    mergeScoped(raw, scoped, workspaceId);
    await store.save(raw);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

export async function resetDb(): Promise<void> {
  await store.reset();
}
