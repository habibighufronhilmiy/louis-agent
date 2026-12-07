import type { Db } from '../types';

export type Store = {
  get(): Promise<Db>;
  save(db: Db): Promise<void>;
  reset(): Promise<void>;
};
