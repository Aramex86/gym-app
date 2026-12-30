/* shared/libs/storage/testing — TEST-ONLY in-memory StorageDriver.
   Never exported from the storage barrel and never imported by app code: a
   silent in-memory fallback in the app would lose data on restart. It exists
   so every test above the driver can run in the node vitest environment. */
import type { StorageDriver, StoredEntry, StoreName } from '../port';
import { StorageError } from '../port';

export interface MemoryDriver extends StorageDriver {
  /** Makes the next read fail, to prove that a failed load changes nothing. */
  failNextRead(): void;
  /** Makes the next write fail, to prove that a failed save changes nothing. */
  failNextWrite(): void;
  /** Plain copy of everything in the database, to compare before and after. */
  dump(): Record<string, Record<string, unknown>>;
}

export function createMemoryDriver(stores: readonly StoreName[]): MemoryDriver {
  const state = new Map<StoreName, Map<string, unknown>>(
    stores.map((store) => [store, new Map<string, unknown>()]),
  );
  let failRead = false;
  let failWrite = false;

  const storeMap = (store: StoreName): Map<string, unknown> => {
    const map = state.get(store);
    if (!map) throw new StorageError('unknown-store', `store "${store}" does not exist in this storage`);
    return map;
  };

  const driver: MemoryDriver = {
    async list(store) {
      if (failRead) { failRead = false; throw new StorageError('read-failed', `read of store "${store}" failed`); }
      const map = storeMap(store);
      return [...map.entries()].map(([key, value]) => ({ key, value: structuredClone(value) })).sort(byKey);
    },
    async get(store, key) {
      if (failRead) { failRead = false; throw new StorageError('read-failed', `read of store "${store}" failed`); }
      const map = storeMap(store);
      return map.has(key) ? (structuredClone(map.get(key)) as unknown) : undefined;
    },
    async put(store, key, value) {
      if (failWrite) { failWrite = false; throw new StorageError('write-failed', `write to store "${store}" failed`); }
      storeMap(store).set(key, structuredClone(value));
    },
    async remove(store, key) {
      if (failWrite) { failWrite = false; throw new StorageError('write-failed', `write to store "${store}" failed`); }
      storeMap(store).delete(key);
    },
    async replaceAll({ clear, puts }) {
      if (failWrite) { failWrite = false; throw new StorageError('write-failed', 'replaceAll failed'); }
      // WHY: build the whole next state first and swap it in only then — a
      // failing put must leave the current state intact (all-or-nothing).
      const next = new Map<StoreName, Map<string, unknown>>(
        [...state.entries()].map(([store, map]) => [store, new Map(map)]),
      );
      for (const store of clear) {
        if (!next.has(store)) throw new StorageError('unknown-store', `store "${store}" does not exist in this storage`);
        next.get(store)!.clear();
      }
      for (const entry of puts as readonly (StoredEntry & { store: StoreName })[]) {
        const map = next.get(entry.store);
        if (!map) throw new StorageError('unknown-store', `store "${entry.store}" does not exist in this storage`);
        map.set(entry.key, structuredClone(entry.value));
      }
      for (const [store, map] of next) state.set(store, map);
    },
    async close() {
      /* nothing to close in memory */
    },
    failNextRead() {
      failRead = true;
    },
    failNextWrite() {
      failWrite = true;
    },
    dump() {
      const dump: Record<string, Record<string, unknown>> = {};
      for (const [store, map] of state) {
        dump[store] = {};
        for (const [key, value] of map) dump[store][key] = structuredClone(value) as Record<string, unknown>;
      }
      return dump;
    },
  };
  return driver;
}

const byKey = (a: StoredEntry, b: StoredEntry): number => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
