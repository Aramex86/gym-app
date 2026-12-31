/* tests for entities/backup — round trip, the access-code rules, whole-file
   safety and migration on load, over an in-memory storage. */
import { describe, expect, it } from 'vitest';
import { createMemoryDriver } from '@shared/libs/storage/testing/memory-driver';
import { createStorage, type Storage } from '@shared/libs/storage';
import { STORES } from '@shared/config/storage';
import { BACKUP_FORMAT_VERSION, type BackupFile } from '../types';
import { createBackup, backupToJson, restoreBackup } from '../api';
import { PROFILE_SCHEMA_VERSION, readProfile, saveProfile, type Profile } from '@entities/profile';
import { readSettings, saveAccessCode, saveSettings } from '@entities/settings';

const profile = (): Profile => ({
  schemaVersion: PROFILE_SCHEMA_VERSION,
  goal: 'mass',
  heightCm: 180,
  weightKg: 80,
  age: 30,
  experience: 'beginner',
  breakMonths: 0,
  days: ['mon'],
  minutes: 45,
  equipment: [],
  soreAreas: [],
  medical: {
    heart: false, bloodPressure: false, surgery: false, freshInjury: false,
    diabetes: false, kidney: false, stomach: false,
  },
  doctorConfirmed: true,
  healthDetails: '',
});

const makeHarness = () => {
  const stores = [STORES.profile, STORES.settings, STORES.bodyWeight, STORES.plan, STORES.workout];
  const driver = createMemoryDriver(stores);
  const storage: Storage = createStorage(driver, stores);
  const dump = () => driver.dump();
  return { driver, storage, dump };
};

const buildFile = (records: BackupFile['records']): string =>
  backupToJson({ formatVersion: BACKUP_FORMAT_VERSION, createdAt: '2026-12-30T10:00:00.000Z', records });

describe('backup api', () => {
  it('round trip: backup → wipe → restore returns the same profile and settings', async () => {
    const { storage, dump } = makeHarness();
    const saved = profile();
    await saveProfile(saved, storage);
    await saveSettings({ schemaVersion: 1, accessCode: '42', lastBackupAt: '2026-12-01T00:00:00.000Z' }, storage);
    const file = await createBackup(storage);
    await storage.deleteAll();
    expect(dump()).toEqual({ profile: {}, settings: {}, bodyWeight: {}, plan: {}, workout: {} });
    await restoreBackup(backupToJson(file), storage);
    expect(await readProfile(storage)).toEqual(saved);
    const settings = await readSettings(storage);
    expect(settings.accessCode).toBeNull(); // the file carries no code; the store was empty at restore
    expect(settings.lastBackupAt).toBe('2026-12-01T00:00:00.000Z');
  });

  it('the access code is nowhere in the backup JSON', async () => {
    const { storage } = makeHarness();
    await saveAccessCode('1234', storage);
    const file = await createBackup(storage);
    const text = backupToJson(file);
    expect(text).not.toContain('1234');
    const settingsEntry = file.records.find((record) => record.store === STORES.settings);
    expect(settingsEntry?.entries[0]?.value).not.toHaveProperty('accessCode');
  });

  it('a load keeps the phone access code', async () => {
    const { storage } = makeHarness();
    await saveAccessCode('1234', storage);
    const file = buildFile([{ store: STORES.profile, entries: [] }]);
    await restoreBackup(file, storage);
    expect((await readSettings(storage)).accessCode).toBe('1234');
  });

  it('a hand-edited access code in the file is ignored', async () => {
    const { storage } = makeHarness();
    await saveAccessCode('1234', storage);
    const file = buildFile([
      { store: STORES.settings, entries: [{ key: 'current', value: { schemaVersion: 1, accessCode: '9999', lastBackupAt: null } }] },
    ]);
    await restoreBackup(file, storage);
    expect((await readSettings(storage)).accessCode).toBe('1234');
  });

  it('a broken file changes nothing and returns its own code', async () => {
    const cases: [string, string][] = [
      ['not json', 'invalid-json'],
      ['{"hello":1}', 'not-a-backup'],
      ['formatVersion 2', 'unsupported-version'],
      ['unknown store', 'invalid-record'],
      ['entry without schemaVersion', 'invalid-record'],
    ];
    for (const [name, expectedCode] of cases) {
      const { storage, dump } = makeHarness();
      await saveProfile(profile(), storage);
      const before = dump();
      const text =
        name === 'formatVersion 2'
          ? buildFile([]).replace('"formatVersion": 1', '"formatVersion": 2')
          : name === 'unknown store'
            ? buildFile([{ store: 'foo', entries: [] }])
            : name === 'entry without schemaVersion'
              ? buildFile([{ store: STORES.profile, entries: [{ key: 'current', value: { goal: 'mass' } }] }])
              : name;
      let thrown: unknown;
      try {
        await restoreBackup(text, storage);
      } catch (error) {
        thrown = error;
      }
      expect(thrown, name).toBeDefined();
      expect((thrown as { code?: string }).code, name).toBe(expectedCode);
      expect(dump(), name).toEqual(before);
    }
  });

  it('an older record is migrated while loading', async () => {
    const { storage } = makeHarness();
    const file = buildFile([
      { store: STORES.profile, entries: [{ key: 'current', value: { schemaVersion: 0, goal: 'cut' } }] },
    ]);
    await restoreBackup(file, storage);
    const restored = await readProfile(storage);
    expect(restored?.schemaVersion).toBe(PROFILE_SCHEMA_VERSION);
    expect(restored?.doctorConfirmed).toBe(false);
    expect(restored?.goal).toBe('cut');
  });

  it('a record newer than this build is refused and nothing changes', async () => {
    const { storage, dump } = makeHarness();
    await saveProfile(profile(), storage);
    const before = dump();
    const file = buildFile([
      { store: STORES.profile, entries: [{ key: 'current', value: { schemaVersion: PROFILE_SCHEMA_VERSION + 1, goal: 'cut' } }] },
    ]);
    await expect(restoreBackup(file, storage)).rejects.toMatchObject({ name: 'RestoreError', code: 'too-new-record' });
    expect(dump()).toEqual(before);
  });

  it('a record with a migration gap is refused as unreadable and nothing changes', async () => {
    const { storage, dump } = makeHarness();
    await saveProfile(profile(), storage);
    const before = dump();
    // The settings ladder is empty, so a hand-made file can offer a settings
    // record at schemaVersion 0 with no path to the current version (review
    // P2): the parser accepts it, so the caller must still see a RestoreError.
    const file = buildFile([
      { store: STORES.settings, entries: [{ key: 'current', value: { schemaVersion: 0, lastBackupAt: null } }] },
    ]);
    await expect(restoreBackup(file, storage)).rejects.toMatchObject({
      name: 'RestoreError', code: 'unreadable-record',
    });
    expect(dump()).toEqual(before);
  });

  it('a failed write changes nothing', async () => {
    const { driver, storage, dump } = makeHarness();
    await saveProfile(profile(), storage);
    const before = dump();
    driver.failNextWrite();
    await expect(restoreBackup(buildFile([{ store: STORES.profile, entries: [] }]), storage))
      .rejects.toMatchObject({ name: 'RestoreError', code: 'write-failed' });
    expect(dump()).toEqual(before);
  });

  it('a failed read changes nothing', async () => {
    const { driver, storage, dump } = makeHarness();
    await saveProfile(profile(), storage);
    const before = dump();
    driver.failNextRead();
    await expect(restoreBackup(buildFile([{ store: STORES.profile, entries: [] }]), storage))
      .rejects.toMatchObject({ name: 'RestoreError', code: 'read-failed' });
    expect(dump()).toEqual(before);
  });
});
