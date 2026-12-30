/* entities/backup — the format of the one JSON backup file and the typed
   errors a broken file raises. Task 16 (backup screen) renders these codes
   as Russian texts; a restore writes nothing until the whole file passed
   validation. */

export const BACKUP_FORMAT_VERSION = 1;

export interface BackupEntry {
  key: string;
  /** The stored record, already at the current schema version. */
  value: Record<string, unknown>;
}

export interface BackupStore {
  store: string;
  entries: BackupEntry[];
}

/** One JSON file: the format version, when it was made, and every record. */
export interface BackupFile {
  formatVersion: number;
  createdAt: string;
  records: BackupStore[];
}
