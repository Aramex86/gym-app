/* shared/libs/storage — public API of the storage library.
   The barrel exports the whole business-free storage toolkit (port, wrapper,
   migrations, IndexedDB driver, persistent-storage question, backup-record
   contract). Nothing from testing/ — the in-memory driver is test-only. */
export type { StoreName, StoredEntry, StorageDriver, StorageErrorCode } from './port';
export { StorageError } from './port';
export type { Storage } from './storage';
export { createStorage } from './storage';
export { migrateRecord, type MigrationStep, MigrationError, type MigrationErrorCode } from './migrate';
export { createIndexedDbDriver, type IndexedDbOptions } from './idb';
export {
  requestPersistentStorage,
  readPersistentStorage,
  type PersistAnswer,
  type PersistManager,
  type PersistedAnswer,
  type PersistedManager,
} from './persist';
export type { RecordBackup } from './record';
