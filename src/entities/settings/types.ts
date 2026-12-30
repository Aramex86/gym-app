/* entities/settings — the settings record of the phone: the access code and
   the date of the last backup (docs/plan.md section 6). The access code
   never leaves the phone, so a backup file carries no copy of it. */

/** The settings record. `accessCode` is the code the owner typed once; null
    until then. `lastBackupAt` is the ISO date-time of the last backup the
    owner actually saved, or null. */
export interface Settings {
  schemaVersion: number;
  accessCode: string | null;
  lastBackupAt: string | null;
}

export const SETTINGS_SCHEMA_VERSION = 1;

export const SETTINGS_DEFAULTS: Settings = {
  schemaVersion: SETTINGS_SCHEMA_VERSION,
  accessCode: null,
  lastBackupAt: null,
};
