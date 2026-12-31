/* tests for entities/body-weight — date key, save/list, validation, backup. */
import { describe, expect, it } from 'vitest';
import { createMemoryDriver } from '@shared/libs/storage/testing/memory-driver';
import { createStorage, type Storage } from '@shared/libs/storage';
import { STORES } from '@shared/config/storage';
import { createBackup } from '@entities/backup/api';
import { BODY_WEIGHT_SCHEMA_VERSION } from '../types';
import { listBodyWeights, localDateKey, saveBodyWeight } from '../api';

const ALL = [STORES.profile, STORES.settings, STORES.bodyWeight, STORES.plan, STORES.workout];
const makeStorage = (): Storage => createStorage(createMemoryDriver(ALL), ALL);
const record = (date: string, weightKg: number) => ({ schemaVersion: BODY_WEIGHT_SCHEMA_VERSION, date, weightKg });

describe('body-weight api', () => {
  it('localDateKey uses the local day', () => {
    expect(localDateKey(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
  });

  it('save then list gives the record; the same date keeps one record', async () => {
    const storage = makeStorage();
    await saveBodyWeight(record('2026-01-05', 80), storage);
    expect(await listBodyWeights(storage)).toEqual([record('2026-01-05', 80)]);
    await saveBodyWeight(record('2026-01-05', 82), storage);
    expect(await listBodyWeights(storage)).toEqual([record('2026-01-05', 82)]);
  });

  it('rejects a weight of 0 and leaves the store empty', async () => {
    const storage = makeStorage();
    await expect(saveBodyWeight(record('2026-01-05', 0), storage)).rejects.toBeInstanceOf(RangeError);
    expect(await listBodyWeights(storage)).toEqual([]);
  });

  it('rejects a date that is not YYYY-MM-DD', async () => {
    const storage = makeStorage();
    await expect(saveBodyWeight(record('05.01.2026', 80), storage)).rejects.toBeInstanceOf(RangeError);
  });

  it('a backup includes the bodyWeight store with the saved record', async () => {
    const storage = makeStorage();
    await saveBodyWeight(record('2026-01-05', 80), storage);
    const file = await createBackup(storage);
    const text = JSON.stringify(file.records);
    expect(text).toContain(STORES.bodyWeight);
    expect(text).toContain('2026-01-05');
  });
});
