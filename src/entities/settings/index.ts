/* entities/settings — the settings record of the phone (FSAA entities layer):
   the access code the owner typed once, and the date of the last backup.
   The code never leaves the phone (backup/registry → toFile drops it). */

export type { Settings } from './types';
export { SETTINGS_SCHEMA_VERSION, SETTINGS_DEFAULTS } from './types';
export {
  SETTINGS_KEY,
  settingsRecord,
  readSettings,
  saveSettings,
  saveAccessCode,
  markBackupMade,
} from './api';
