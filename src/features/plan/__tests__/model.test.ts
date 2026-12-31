/* tests for features/plan/model — number text, week subtitle, card toggle and the plan read. */
import { describe, expect, it } from 'vitest';
import { createMemoryDriver } from '@shared/libs/storage/testing/memory-driver';
import { createStorage } from '@shared/libs/storage';
import { STORES } from '@shared/config/storage';
import { EMPTY_DRAFT, PROFILE_SCHEMA_VERSION, type Profile } from '@entities/profile';
import { healthBasis, saveProfileWithPlan, type PlanWeek } from '@entities/plan';
import { exerciseCount, formatLoad } from '../model/format';
import { loadPlanScreen, toggleCard, weekSubtitle } from '../model/view';

const ALL = [STORES.profile, STORES.settings, STORES.bodyWeight, STORES.plan];
const harness = () => {
  const driver = createMemoryDriver(ALL);
  return { driver, storage: createStorage(driver, ALL) };
};
const PROFILE = { schemaVersion: PROFILE_SCHEMA_VERSION } as Profile;
const week = (n: 1 | 2 | 3 | 4): PlanWeek => ({ week: n, intro: n <= 2, days: [] });
const READY = {
  status: 'ready' as const,
  startDate: '2027-01-01',
  weeks: [week(1), week(2), week(3), week(4)],
};

describe('format', () => {
  it('formats the load', () => {
    expect(formatLoad(37.5, 4, 8)).toBe('37,5 кг, 4 × 8');
    expect(formatLoad(null, 4, 10)).toBe('Свой вес, 4 × 10');
  });
  it('pluralises exercises', () => {
    expect(exerciseCount(1)).toBe('1 упражнение');
    expect(exerciseCount(4)).toBe('4 упражнения');
    expect(exerciseCount(5)).toBe('5 упражнений');
    expect(exerciseCount(8)).toBe('8 упражнений');
    expect(exerciseCount(11)).toBe('11 упражнений');
    expect(exerciseCount(21)).toBe('21 упражнение');
  });
});

describe('view rules', () => {
  it('picks the subtitle', () => {
    expect(weekSubtitle(week(1), 1)).toBe('Вводная неделя: лёгкие веса');
    expect(weekSubtitle(week(3), 3)).toBe('Сейчас неделя 3, обычные веса');
    expect(weekSubtitle(week(4), 3)).toBe('Неделя 4, обычные веса');
  });
  it('toggles one open card', () => {
    expect(toggleCard(0, 0)).toBeNull();
    expect(toggleCard(0, 2)).toBe(2);
    expect(toggleCard(null, 1)).toBe(1);
  });
});

describe('loadPlanScreen', () => {
  it('is missing on an empty store', async () => {
    expect(await loadPlanScreen(harness().storage)).toEqual({ kind: 'missing' });
  });

  it('is ready with week 1 before the start', async () => {
    const { storage } = harness();
    await saveProfileWithPlan(PROFILE, READY, healthBasis(EMPTY_DRAFT), storage);
    const state = await loadPlanScreen(storage, new Date(2026, 11, 30));
    expect(state).toMatchObject({ kind: 'ready', current: 1 });
  });

  it('is not-enough for a stored not-enough plan', async () => {
    const { storage } = harness();
    await saveProfileWithPlan(PROFILE, { status: 'not-enough' }, healthBasis(EMPTY_DRAFT), storage);
    expect(await loadPlanScreen(storage)).toEqual({ kind: 'not-enough' });
  });

  it('is error when the read fails', async () => {
    const { driver, storage } = harness();
    driver.failNextRead();
    expect(await loadPlanScreen(storage)).toEqual({ kind: 'error' });
  });

  it('gives the same state after a restart', async () => {
    const { driver, storage } = harness();
    await saveProfileWithPlan(PROFILE, READY, healthBasis(EMPTY_DRAFT), storage);
    const now = new Date(2027, 0, 10);
    expect(await loadPlanScreen(createStorage(driver, ALL), now)).toEqual(await loadPlanScreen(storage, now));
  });
});
