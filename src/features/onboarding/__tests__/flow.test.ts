/* tests for features/onboarding/model — pure flow rules and the async loaders. */
import { describe, expect, it } from 'vitest';
import { createMemoryDriver } from '@shared/libs/storage/testing/memory-driver';
import { createStorage, type Storage } from '@shared/libs/storage';
import { STORES } from '@shared/config/storage';
import { EMPTY_DRAFT, PROFILE_KEY, PROFILE_SCHEMA_VERSION, saveOnboardingDraft, saveProfile, type Profile } from '@entities/profile';
import {
  bodyValues,
  breakValues,
  buildProfile,
  canLeaveDays,
  canLeaveGoal,
  canLeaveHealth,
  daysValues,
  firstBlockedStep,
  gateView,
  nextStep,
  prevStep,
  requestedStep,
  stepAfter,
  toggleDoctor,
} from '../model/flow';
import { loadDraft, loadProfileStatus } from '../model/load';
import { healthBasis, saveProfileWithPlan, type HealthBasis } from '@entities/plan';

const ALL = [STORES.profile, STORES.settings, STORES.bodyWeight, STORES.plan];
const makeStorage = (): Storage => createStorage(createMemoryDriver(ALL), ALL);
/** Saves a profile together with a plan version built on `basis`. */
const withPlan = async (storage: Storage, profile: Partial<Profile>, basis: HealthBasis = healthBasis(EMPTY_DRAFT)) => {
  await saveProfileWithPlan(
    { schemaVersion: PROFILE_SCHEMA_VERSION, ...profile } as Profile,
    { status: 'not-enough' },
    basis,
    storage,
  );
};
const STEP_3 = {
  ...EMPTY_DRAFT,
  step: 3,
  goal: 'mass' as const,
  heightCm: 182,
  weightKg: 84,
  age: 35,
  breakMonths: 8,
  experience: 'advanced' as const,
};

describe('flow rules', () => {
  it('moves between steps inside 1..6', () => {
    expect(nextStep(3)).toBe(4);
    expect(nextStep(6)).toBe(6);
    expect(prevStep(1)).toBe(1);
    expect(prevStep(3)).toBe(2);
  });

  it('fills defaults and clamps to the ranges', () => {
    expect(bodyValues(EMPTY_DRAFT)).toEqual({ heightCm: 175, weightKg: 75, age: 30 });
    expect(bodyValues({ ...EMPTY_DRAFT, heightCm: 250 }).heightCm).toBe(220);
    expect(breakValues(EMPTY_DRAFT)).toEqual({ breakMonths: 6, experience: 'intermediate' });
  });

  it('allows leaving the goal screen only with a goal', () => {
    expect(canLeaveGoal(EMPTY_DRAFT)).toBe(false);
    expect(canLeaveGoal({ ...EMPTY_DRAFT, goal: 'cut' })).toBe(true);
  });

  it('maps every profile status to a gate view', () => {
    expect(gateView('loading')).toBe('wait');
    expect(gateView('none')).toBe('redirect');
    expect(gateView('error')).toBe('error');
    expect(gateView('done')).toBe('show');
    expect(gateView('stale')).toBe('summary');
  });

  it('reads the step a link asks for', () => {
    expect(requestedStep('?step=4')).toBe(4);
    expect(requestedStep('?step=6')).toBe(6);
    expect(requestedStep('?step=5')).toBeNull();
    expect(requestedStep('')).toBeNull();
  });
});

describe('loaders', () => {
  it('gives the empty draft on empty storage', async () => {
    expect(await loadDraft(makeStorage())).toEqual(EMPTY_DRAFT);
  });

  it('resumes on step 3 with the answers', async () => {
    const storage = makeStorage();
    await saveOnboardingDraft(STEP_3, storage);
    expect(await loadDraft(storage)).toMatchObject({ ...STEP_3, weightDate: expect.any(String) });
  });

  it('going back keeps every answer', async () => {
    const storage = makeStorage();
    await saveOnboardingDraft(STEP_3, storage);
    await saveOnboardingDraft({ ...(await loadDraft(storage)), step: 2 }, storage);
    expect(await loadDraft(storage)).toMatchObject({ ...STEP_3, step: 2, weightDate: expect.any(String) });
  });

  it('reports none, done and error for the profile', async () => {
    const empty = makeStorage();
    expect(await loadProfileStatus(empty)).toBe('none');

    const done = makeStorage();
    await withPlan(done, {});
    expect(await loadProfileStatus(done)).toBe('done');

    const noPlan = makeStorage();
    await saveProfile({ schemaVersion: PROFILE_SCHEMA_VERSION } as Profile, noPlan);
    expect(await loadProfileStatus(noPlan)).toBe('stale');

    const broken = makeStorage();
    await broken.put(STORES.profile, PROFILE_KEY, { schemaVersion: PROFILE_SCHEMA_VERSION + 1 });
    expect(await loadProfileStatus(broken)).toBe('error');
  });

  it('keeps a profile with an unconfirmed doctor flag out of the app, and lets a confirmed one in', async () => {
    const blocked = makeStorage();
    await saveProfile(
      { schemaVersion: PROFILE_SCHEMA_VERSION, medical: { bloodPressure: true }, doctorConfirmed: false } as unknown as Profile,
      blocked,
    );
    expect(await loadProfileStatus(blocked)).toBe('none');

    const confirmed = makeStorage();
    await withPlan(
      confirmed,
      { medical: { bloodPressure: true }, doctorConfirmed: true } as unknown as Partial<Profile>,
      { soreAreas: [], doctorFlags: ['bloodPressure'], doctorConfirmed: true, healthDetails: '' },
    );
    expect(await loadProfileStatus(confirmed)).toBe('done');
  });

  it('closes /plan when a finished profile is followed by a draft with an unconfirmed doctor flag', async () => {
    const storage = makeStorage();
    await withPlan(storage, { medical: {}, doctorConfirmed: false } as unknown as Partial<Profile>);
    expect(await loadProfileStatus(storage)).toBe('done');
    await saveOnboardingDraft({ ...EMPTY_DRAFT, step: 5, doctorFlags: ['bloodPressure'], doctorConfirmed: false }, storage);
    expect(await loadProfileStatus(storage)).toBe('none');
    // WHY: plan 07 owner rule 2026-12-31 - health changed and not pressed again: stale, not done.
    const confirmedDraft = { ...EMPTY_DRAFT, step: 5, doctorFlags: ['bloodPressure' as const], doctorConfirmed: true };
    await saveOnboardingDraft(confirmedDraft, storage);
    expect(await loadProfileStatus(storage)).toBe('stale');
    await withPlan(storage, { medical: {}, doctorConfirmed: false } as unknown as Partial<Profile>, healthBasis(confirmedDraft));
    expect(await loadProfileStatus(storage)).toBe('done');
  });

  it('is stale with one more sore area than the plan basis, done in another order', async () => {
    const storage = makeStorage();
    await withPlan(storage, {}, { soreAreas: ['knees', 'back'], doctorFlags: [], doctorConfirmed: false, healthDetails: '' });
    await saveOnboardingDraft({ ...EMPTY_DRAFT, soreAreas: ['back', 'knees'] }, storage);
    expect(await loadProfileStatus(storage)).toBe('done');
    await saveOnboardingDraft({ ...EMPTY_DRAFT, soreAreas: ['back', 'knees', 'neck'] }, storage);
    expect(await loadProfileStatus(storage)).toBe('stale');
  });
});

const COMPLETE = {
  ...STEP_3,
  step: 6,
  days: ['mon', 'wed', 'fri'] as const,
  minutes: 75,
  equipment: ['barbell', 'dumbbells'] as const,
  soreAreas: ['knees'] as const,
};
const complete = (patch = {}) => ({ ...COMPLETE, days: [...COMPLETE.days], equipment: [...COMPLETE.equipment], soreAreas: [...COMPLETE.soreAreas], ...patch });

describe('days and health rules', () => {
  it('shows 60 minutes while unanswered', () => {
    expect(daysValues(EMPTY_DRAFT).minutes).toBe(60);
    expect(daysValues({ ...EMPTY_DRAFT, minutes: 90 }).minutes).toBe(90);
  });

  it('leaves screen 4 only with a day and a piece of equipment', () => {
    expect(canLeaveDays({ ...EMPTY_DRAFT, days: [], equipment: ['barbell'] })).toBe(false);
    expect(canLeaveDays({ ...EMPTY_DRAFT, days: ['mon'], equipment: [] })).toBe(false);
    expect(canLeaveDays({ ...EMPTY_DRAFT, days: ['mon'], equipment: ['barbell'] })).toBe(true);
  });

  it('takes the confirmation off on every doctor toggle', () => {
    const confirmed = { doctorFlags: ['heart' as const], doctorConfirmed: true };
    expect(toggleDoctor(confirmed, 'surgery')).toEqual({ doctorFlags: ['heart', 'surgery'], doctorConfirmed: false });
    expect(toggleDoctor(confirmed, 'heart')).toEqual({ doctorFlags: [], doctorConfirmed: false });
    expect(toggleDoctor({ doctorFlags: ['freshInjury'] }, 'heart').doctorFlags).toEqual(['heart', 'freshInjury']);
  });

  it('blocks screen 5 only for an unconfirmed doctor flag', () => {
    expect(canLeaveHealth({ doctorFlags: ['bloodPressure'], doctorConfirmed: false })).toBe(false);
    expect(canLeaveHealth({ doctorFlags: ['bloodPressure'], doctorConfirmed: true })).toBe(true);
    expect(canLeaveHealth({ doctorFlags: [], doctorConfirmed: false })).toBe(true);
  });

  it('saves the blocked step, not the summary, after Next when editing from the summary', () => {
    expect(stepAfter(3, true, complete({ days: [] }))).toBe(4);
    expect(stepAfter(3, true, complete({ doctorFlags: ['heart'] }))).toBe(5);
    expect(stepAfter(4, true, complete())).toBe(6);
    expect(stepAfter(3, false, complete({ days: [] }))).toBe(4);
    expect(stepAfter(1, false, complete())).toBe(2);
  });

  it('names the first screen that is not answered', () => {
    expect(firstBlockedStep({ ...complete(), goal: null })).toBe(1);
    expect(firstBlockedStep(complete({ days: [] }))).toBe(4);
    expect(firstBlockedStep(complete({ doctorFlags: ['heart'] }))).toBe(5);
    expect(firstBlockedStep(complete())).toBeNull();
  });

  it('builds the profile only from a complete draft', () => {
    expect(buildProfile(complete({ doctorFlags: ['bloodPressure'], doctorConfirmed: false }))).toBeNull();
    const profile = buildProfile(complete({ doctorFlags: ['bloodPressure'], doctorConfirmed: true, healthDetails: 'x'.repeat(600) }));
    expect(profile).toMatchObject({
      schemaVersion: PROFILE_SCHEMA_VERSION,
      goal: 'mass',
      minutes: 75,
      days: ['mon', 'wed', 'fri'],
      equipment: ['barbell', 'dumbbells'],
      soreAreas: ['knees'],
      doctorConfirmed: true,
    });
    expect(profile?.medical).toEqual({
      heart: false, bloodPressure: true, surgery: false, freshInjury: false,
      diabetes: false, kidney: false, stomach: false,
    });
    expect(profile?.healthDetails).toHaveLength(500);
  });
});
