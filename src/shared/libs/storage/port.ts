/* shared/libs/storage — the port every storage backend implements.
   Business-free: no IndexedDB import, no business words (the store names live
   in src/shared/config/storage). One error type for the whole storage layer. */

export type StoreName = string;

/** One value of a store: a plain JSON object kept under a string key. */
export interface StoredEntry {
  key: string;
  value: unknown;
}

export type StorageErrorCode =
  | 'unsupported'    // this browser has no IndexedDB
  | 'open-failed'    // the database did not open
  | 'read-failed'
  | 'write-failed'
  | 'unknown-store'; // a store name the database does not have

/** The only error the storage layer raises; `code` is what callers branch on. */
export class StorageError extends Error {
  readonly code: StorageErrorCode;

  constructor(code: StorageErrorCode, message: string, cause?: unknown) {
    super(message, cause === undefined ? undefined : { cause });
    this.name = 'StorageError';
    this.code = code;
  }
}

/** What the wrapper needs from a database. One implementation per backend. */
export interface StorageDriver {
  list(store: StoreName): Promise<StoredEntry[]>;
  get(store: StoreName, key: string): Promise<unknown | undefined>;
  put(store: StoreName, key: string, value: unknown): Promise<void>;
  remove(store: StoreName, key: string): Promise<void>;
  /** Clears the named stores and writes the entries inside ONE transaction: all or nothing. */
  replaceAll(input: {
    clear: readonly StoreName[];
    puts: readonly (StoredEntry & { store: StoreName })[];
  }): Promise<void>;
  close(): Promise<void>;
}
