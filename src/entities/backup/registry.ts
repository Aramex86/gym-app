/* entities/backup — the one list of records that take part in a backup file.
   A new entity adds exactly one line here (its RecordBackup comes from its
   own slice); the backup api walks this registry. */
import type { RecordBackup } from '@shared/libs/storage';
import { profileRecord } from '@entities/profile';
import { settingsRecord } from '@entities/settings';
import { bodyWeightRecord } from '@entities/body-weight';
import { planRecord } from '@entities/plan';
import { workoutRecord } from '@entities/workout';

export const RECORD_BACKUPS: readonly RecordBackup[] = [
  profileRecord,
  settingsRecord,
  bodyWeightRecord,
  planRecord,
  workoutRecord,
];
