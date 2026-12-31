/* tests for the onboarding draft in entities/profile — resume, bodyWeight
   side record, normalising of a hand-edited draft, schema guards. */
import { describe, expect, it } from 'vitest';
import { createMemoryDriver } from '@shared/libs/storage/testing/memory-driver';
import { createStorage, type Storage } from '@shared/libs/storage';
import { STORES } from '@shared/config/storage';
import { listBodyWeights, localDateKey } from '@entities/body-weight';
import { EMPTY_DRAFT, PROFILE_DRAFT_KEY, PROFILE_SCHEMA_VERSION, readOnboardingDraft, readProfile, saveOnboardingDraft } from '../index';

const ALL = [STORES.profile, STORES.settings, STORES.bodyWeight];
const makeStorage = (): Storage => createStorage(createMemoryDriver(ALL), ALL);
const DRAFT_AT_STEP_3 = { ...EMPTY_DRAFT, step: 3, goal: 'mass' as const, heightCm: 182, weightKg: 84, age: 35 };
const NOW = new Date(2026, 5, 10, 12, 0);

describe('onboarding draft', () => {
  it('gives null when nothing is stored', async () => {
    expect(await readOnboardingDraft(makeStorage())).toBeNull();
  });

  it('save then read returns the same answers and step 3', async () => {
    const storage = makeStorage();
    await saveOnboardingDraft(DRAFT_AT_STEP_3, storage, NOW);
    const read = await readOnboardingDraft(storage);
    expect(read).toMatchObject({ step: 3, goal: 'mass', heightCm: 182, weightKg: 84, age: 35 });
  });

  it('the first save with a weight creates one bodyWeight record; a later weight updates it', async () => {
    const storage = makeStorage();
    const first = await saveOnboardingDraft(DRAFT_AT_STEP_3, storage, NOW);
    expect(await listBodyWeights(storage)).toEqual([
      { schemaVersion: 1, date: localDateKey(NOW), weightKg: 84 },
    ]);
    await saveOnboardingDraft({ ...first, weightKg: 86 }, storage, new Date(2026, 5, 11));
    const list = await listBodyWeights(storage);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ date: localDateKey(NOW), weightKg: 86 });
  });

  it('a save without a weight creates no bodyWeight record', async () => {
    const storage = makeStorage();
    await saveOnboardingDraft({ ...DRAFT_AT_STEP_3, weightKg: null }, storage, NOW);
    expect(await listBodyWeights(storage)).toHaveLength(0);
  });

  it('a draft is not a finished profile', async () => {
    const storage = makeStorage();
    await saveOnboardingDraft(DRAFT_AT_STEP_3, storage, NOW);
    expect(await readProfile(storage)).toBeNull();
  });

  it('normalises a stored draft with a wrong goal and step', async () => {
    const storage = makeStorage();
    await storage.put(STORES.profile, PROFILE_DRAFT_KEY, { ...DRAFT_AT_STEP_3, goal: 'fly', step: 9 });
    const read = await readOnboardingDraft(storage);
    expect(read).toMatchObject({ goal: null, step: 1, heightCm: 182, weightKg: 84, age: 35 });
  });

  it('rejects a stored draft from a newer schema with too-new', async () => {
    const storage = makeStorage();
    await storage.put(STORES.profile, PROFILE_DRAFT_KEY, { ...DRAFT_AT_STEP_3, schemaVersion: PROFILE_SCHEMA_VERSION + 1 });
    await expect(readOnboardingDraft(storage)).rejects.toMatchObject({ code: 'too-new' });
  });

  it('normalises the days, health and equipment answers of a stored draft', async () => {
    const storage = makeStorage();
    await storage.put(STORES.profile, PROFILE_DRAFT_KEY, {
      ...DRAFT_AT_STEP_3,
      days: ['fri', 'mon', 'xx', 'mon'],
      minutes: 50,
      equipment: ['barbell', 'body-weight', 'rope'],
      soreAreas: ['knees', 'tail'],
      doctorFlags: ['heart', 'diabetes'],
      doctorConfirmed: 'yes',
      healthDetails: 'a'.repeat(600),
    });
    const read = await readOnboardingDraft(storage);
    expect(read).toMatchObject({
      days: ['mon', 'fri'],
      minutes: null,
      equipment: ['barbell'],
      soreAreas: ['knees'],
      doctorFlags: ['heart'],
      doctorConfirmed: false,
    });
    expect(read?.healthDetails).toHaveLength(500);
  });

  it('an old draft without the new fields reads with the empty values', async () => {
    const storage = makeStorage();
    await storage.put(STORES.profile, PROFILE_DRAFT_KEY, {
      schemaVersion: 1,
      step: 3,
      goal: 'mass',
      heightCm: 182,
      weightKg: 84,
      age: 35,
    });
    const read = await readOnboardingDraft(storage);
    expect(read).toMatchObject({
      schemaVersion: PROFILE_SCHEMA_VERSION,
      goal: 'mass',
      days: EMPTY_DRAFT.days,
      minutes: EMPTY_DRAFT.minutes,
      equipment: EMPTY_DRAFT.equipment,
      soreAreas: EMPTY_DRAFT.soreAreas,
      doctorFlags: EMPTY_DRAFT.doctorFlags,
      doctorConfirmed: EMPTY_DRAFT.doctorConfirmed,
      healthDetails: EMPTY_DRAFT.healthDetails,
    });
  });

  it('rejects a wrong schemaVersion on save and writes nothing', async () => {
    const storage = makeStorage();
    await expect(
      saveOnboardingDraft({ ...DRAFT_AT_STEP_3, schemaVersion: 0 }, storage, NOW),
    ).rejects.toBeInstanceOf(RangeError);
    expect(await storage.list(STORES.profile)).toHaveLength(0);
    expect(await storage.list(STORES.bodyWeight)).toHaveLength(0);
  });
});
