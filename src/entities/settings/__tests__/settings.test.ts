/* tests for entities/settings — the settings record and its access-code rules
   over an in-memory storage. */
import { describe, expect, it } from 'vitest';
import { createMemoryDriver } from '@shared/libs/storage/testing/memory-driver';
import { createStorage } from '@shared/libs/storage';
import { STORES } from '@shared/config/storage';
import { SETTINGS_SCHEMA_VERSION } from '../types';
import {
  markBackupMade,
  readSettings,
  saveAccessCode,
  saveSettings,
  settingsRecord,
} from '../api';

const makeStorage = () => {
  const driver = createMemoryDriver([STORES.profile, STORES.settings]);
  return { driver, storage: createStorage(driver, [STORES.profile, STORES.settings]) };
};

describe('settings api', () => {
  it('read on an empty store returns the defaults', async () => {
    const { storage } = makeStorage();
    expect(await readSettings(storage)).toEqual({
      schemaVersion: SETTINGS_SCHEMA_VERSION, accessCode: null, lastBackupAt: null,
    });
  });

  it('save then read round trip', async () => {
    const { storage } = makeStorage();
    await saveSettings({ schemaVersion: SETTINGS_SCHEMA_VERSION, accessCode: '42', lastBackupAt: null }, storage);
    expect(await readSettings(storage)).toEqual({
      schemaVersion: SETTINGS_SCHEMA_VERSION, accessCode: '42', lastBackupAt: null,
    });
  });

  it('saveAccessCode trims and keeps lastBackupAt', async () => {
    const { storage } = makeStorage();
    await saveAccessCode(' 1234 ', storage);
    await markBackupMade('2026-12-30T10:00:00.000Z', storage);
    await saveAccessCode(' 5678 ', storage);
    expect(await readSettings(storage)).toEqual({
      schemaVersion: SETTINGS_SCHEMA_VERSION, accessCode: '5678', lastBackupAt: '2026-12-30T10:00:00.000Z',
    });
  });

  it('a blank access code clears it to null', async () => {
    const { storage } = makeStorage();
    await saveAccessCode('1234', storage);
    await saveAccessCode('  ', storage);
    expect((await readSettings(storage)).accessCode).toBeNull();
  });

  it('markBackupMade stores the ISO string and refuses a non-date', async () => {
    const { storage } = makeStorage();
    await saveAccessCode('1234', storage);
    await markBackupMade('2026-12-30T10:00:00.000Z', storage);
    expect((await readSettings(storage)).lastBackupAt).toBe('2026-12-30T10:00:00.000Z');
    expect((await readSettings(storage)).accessCode).toBe('1234');
    await expect(markBackupMade('nope', storage)).rejects.toThrow(RangeError);
  });

  it('saveSettings refuses a wrong schemaVersion', async () => {
    const { storage } = makeStorage();
    await expect(saveSettings({ schemaVersion: 0, accessCode: null, lastBackupAt: null }, storage))
      .rejects.toThrow(RangeError);
  });

  it('toFile drops the access code, keeps schemaVersion and lastBackupAt', () => {
    const inFile = settingsRecord.toFile({ schemaVersion: 1, accessCode: '1234', lastBackupAt: null });
    expect(inFile).not.toHaveProperty('accessCode');
    expect(inFile).toEqual({ schemaVersion: 1, lastBackupAt: null });
  });

  it('fromFile keeps the phone access code and ignores the file one', () => {
    const restored = settingsRecord.fromFile(
      { schemaVersion: 1, lastBackupAt: 'x', accessCode: '9999' },
      { schemaVersion: 1, accessCode: '1234', lastBackupAt: null },
    );
    expect(restored.accessCode).toBe('1234');
    expect(restored.lastBackupAt).toBe('x');
  });
});
