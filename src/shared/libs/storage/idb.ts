/* shared/libs/storage — the IndexedDB StorageDriver: the only file in the
   project allowed to touch `indexedDB`. Opens the database lazily on the
   first call, wraps every failure in StorageError, and proves that a
   forgotten store (a missed DB_VERSION bump) fails loudly, never silently. */
import type { StorageDriver, StoreName, StoredEntry } from './port';
import { StorageError } from './port';

export interface IndexedDbOptions {
  /** Database name. */
  name: string;
  /** Bumped whenever a store is added; stores missing in the database are created on open. */
  version: number;
  stores: readonly StoreName[];
}

/** `factory` is for a browser that keeps IndexedDB elsewhere; normally omitted. */
export function createIndexedDbDriver(options: IndexedDbOptions, factory?: IDBFactory): StorageDriver {
  if (new Set(options.stores).size !== options.stores.length || options.stores.length === 0) {
    throw new RangeError('createIndexedDbDriver expects a non-empty list of unique store names');
  }
  let openPromise: Promise<IDBDatabase> | null = null;

  const open = async (): Promise<IDBDatabase> => {
    const idbFactory = factory ?? globalThis.indexedDB;
    if (!idbFactory) {
      throw new StorageError('unsupported', 'this browser has no IndexedDB');
    }
    // WHY: an open promise that rejects leaves a window.onerror trail — wrap
    // the request's success and error events instead.
    let request: IDBOpenDBRequest;
    try {
      request = idbFactory.open(options.name, options.version);
    } catch (error) {
      // A factory that throws synchronously is still "the database did not open".
      throw new StorageError('open-failed', `database "${options.name}" did not open`, error);
    }
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const store of options.stores) {
        if (!db.objectStoreNames.contains(store)) db.createObjectStore(store, { keyPath: 'key' });
      }
    };
    return new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () =>
        reject(new StorageError('open-failed', `database "${options.name}" did not open`, request.error));
      request.onblocked = () =>
        reject(new StorageError('open-failed', `database "${options.name}" is blocked by another open connection`));
    });
  };

  const db = async (): Promise<IDBDatabase> => (openPromise ??= open());
  const withStore = async <T>(store: StoreName, mode: IDBTransactionMode, run: (objectStore: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
    const database = await db();
    if (!database.objectStoreNames.contains(store)) {
      throw new StorageError('unknown-store', `store "${store}" does not exist in database "${options.name}"`);
    }
    const transaction = database.transaction(store, mode);
    const request = run(transaction.objectStore(store));
    return new Promise<T>((resolve, reject) => {
      // WHY: a read-write transaction can still abort after the request has
      // succeeded (quota exceeded, storage eviction, a tab closing) — a write
      // resolves on the transaction's commit, never on the request's success,
      // or a save that never landed is reported to the caller as a saved one.
      // A read cannot fail after it succeeded, so a request success is final.
      const fail = () =>
        reject(new StorageError(mode === 'readonly' ? 'read-failed' : 'write-failed', `operation on store "${store}" failed`, transaction.error ?? request.error));
      request.onsuccess = () => {
        if (mode === 'readonly') resolve(request.result);
      };
      request.onerror = fail;
      transaction.onabort = fail;
      if (mode === 'readwrite') transaction.oncomplete = () => resolve(request.result);
    });
  };

  return {
    async list(store) {
      const entries = await withStore(store, 'readonly', (objectStore) => objectStore.getAll(undefined) as IDBRequest<StoredEntry[]>);
      return entries.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
    },
    async get(store, key) {
      const row = await withStore<StoredEntry | undefined>(store, 'readonly', (objectStore) => objectStore.get(key) as IDBRequest<StoredEntry | undefined>);
      return row === undefined ? undefined : row.value;
    },
    async put(store, key, value) {
      await withStore(store, 'readwrite', (objectStore) => objectStore.put({ key, value }, key));
    },
    async remove(store, key) {
      await withStore(store, 'readwrite', (objectStore) => objectStore.delete(key));
    },
    async replaceAll({ clear, puts }) {
      const database = await db();
      const storeNames = [...new Set([...clear, ...puts.map((entry) => entry.store)])];
      for (const store of storeNames) {
        if (!database.objectStoreNames.contains(store)) {
          throw new StorageError('unknown-store', `store "${store}" does not exist in database "${options.name}"`);
        }
      }
      // WHY: one transaction over every touched store — an abort rolls the
      // whole replace back, which is what the backup restore relies on.
      const transaction = database.transaction(storeNames, 'readwrite');
      return new Promise<void>((resolve, reject) => {
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(new StorageError('write-failed', 'replaceAll was aborted, nothing is written', transaction.error));
        transaction.onabort = () => reject(new StorageError('write-failed', 'replaceAll was aborted, nothing is written', transaction.error));
        for (const store of clear) transaction.objectStore(store).clear();
        for (const entry of puts) transaction.objectStore(entry.store).put({ key: entry.key, value: entry.value }, entry.key);
      });
    },
    async close() {
      if (!openPromise) return;
      const database = await openPromise.catch(() => null);
      openPromise = null;
      database?.close();
    },
  };
}
