/* shared/libs/storage — the contract between the storage layer and the
   entities that take part in a backup file. Business-free: the business
   words (which store, which fields) stay in the entity. */
import type { MigrationStep } from './migrate';

export interface RecordBackup {
  /** Object store that holds the records of this type. */
  store: string;
  /** Version this entity writes now. */
  version: number;
  /** Version ladder from older versions to `version`; also used when a record is read. */
  migrations: readonly MigrationStep[];
  /** Record → what the file keeps. Return null to leave the record out of the file. */
  toFile(value: Record<string, unknown>): Record<string, unknown> | null;
  /** File record → what to save now. `current` is the record on the phone, if any. */
  fromFile(
    file: Record<string, unknown>,
    current: Record<string, unknown> | undefined,
  ): Record<string, unknown>;
  /** Keep the records on the phone when the file has none for this store (the access code does this). */
  keepWhenMissing: boolean;
}
