/* shared/libs/storage — the business-free wrapper entities use. Adds the
   store-name check (before every driver call) and the one-transaction wipe
   on top of a StorageDriver backend. No caching, no retries, no swallowed
   errors: every call resolves with data or rejects StorageError. */
import type { StorageDriver, StoredEntry, StoreName } from './port';
import { StorageError } from './port';

export interface Storage {
  readonly stores: readonly StoreName[];
  list(store: StoreName): Promise<StoredEntry[]>;
  get(store: StoreName, key: string): Promise<unknown | undefined>;
  put(store: StoreName, key: string, value: unknown): Promise<void>;
  remove(store: StoreName, key: string): Promise<void>;
  /** Clears the named stores and writes the entries in ONE transaction: all or nothing. */
  replaceAll(input: {
    clear: readonly StoreName[];
    puts: readonly (StoredEntry & { store: StoreName })[];
  }): Promise<void>;
  /** Deletes every record of every store in one transaction. */
  deleteAll(): Promise<void>;
  close(): Promise<void>;
}

export function createStorage(driver: StorageDriver, stores: readonly StoreName[]): Storage {
  const known = new Set(stores);
  const check = (store: StoreName): void => {
    if (!known.has(store)) {
      // WHY: reject before the driver — a forgotten store name must fail loudly
      // instead of hitting a missing object store.
      throw new StorageError('unknown-store', `store "${store}" does not exist in this storage`);
    }
  };
  const checkedAll = (names: readonly StoreName[]): void => { for (const name of names) check(name); };

  return {
    stores: [...stores],
    async list(store) {
      check(store);
      return driver.list(store);
    },
    async get(store, key) {
      check(store);
      return driver.get(store, key);
    },
    async put(store, key, value) {
      check(store);
      return driver.put(store, key, value);
    },
    async remove(store, key) {
      check(store);
      return driver.remove(store, key);
    },
    async replaceAll(input) {
      checkedAll(input.clear);
      checkedAll(input.puts.map((entry) => entry.store));
      return driver.replaceAll(input);
    },
    async deleteAll() {
      return this.replaceAll({ clear: stores, puts: [] });
    },
    async close() {
      return driver.close();
    },
  };
}
