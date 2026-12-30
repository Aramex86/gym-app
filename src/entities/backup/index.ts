/* entities/backup — public API: the backup file format, the parser, the
   create/restore functions. The registry stays internal (task 03+ register
   their record by editing registry.ts, not this barrel). */

export type { BackupEntry, BackupFile, BackupStore } from './types';
export { BACKUP_FORMAT_VERSION } from './types';
export type { RestoreErrorCode } from './parse';
export { RestoreError, parseBackup } from './parse';
export { createBackup, backupToJson, restoreBackup } from './api';
