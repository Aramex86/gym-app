/* entities/plan/model-plan — FSAA entities layer pure mapping/validation logic
   between model contract payloads and the stored plan domain shape. */

import { EXERCISES, type Exercise } from '@entities/exercise';
import { doctorBlocks, type Profile } from '@entities/profile';
import { PLAN_REPS, PLAN_SETS, type PlanAnswer, type PlanRequest } from '@shared/config/plan-route';
import { allowedExercises } from './generate';
import { nextTrainingDate, usedDays } from './schedule';
import { INTRO_WEEKS } from './templates';
import type { HealthBasis, PlanContent, PlanWeekNumber } from './types';

/**
 * Source object for a model-plan flow.
 * Do not use when building the request/plan in memory only.
 */
export type ModelPlanSource = {
  profile: Profile;
  basis: HealthBasis;
  hasCurrentPlan: boolean;
  save(content: Extract<PlanContent, { status: 'ready' }>): Promise<void>;
  fallback?(): Promise<boolean>;
};

/**
 * Builds a strict model request from profile fields used by step 1.
 * Returns null when doctor confirmation is required and missing.
 */
export function buildPlanRequest(profile: Profile, exercises: readonly Exercise[] = EXERCISES): PlanRequest | null {
  if (doctorBlocks(profile.medical, profile.doctorConfirmed)) return null;
  return {
    goal: profile.goal,
    heightCm: profile.heightCm,
    weightKg: profile.weightKg,
    age: profile.age,
    experience: profile.experience,
    breakMonths: profile.breakMonths,
    days: [...profile.days],
    minutes: profile.minutes,
    equipment: [...profile.equipment],
    soreAreas: [...profile.soreAreas],
    healthDetails: profile.healthDetails,
    allowedExerciseIds: allowedExercises(profile, exercises).map((exercise) => exercise.id),
  };
}

/** Validation reason for a model answer against a specific request. */
export type PlanCheckFailure = 'unknown-id' | 'sore-area' | 'days' | 'duplicate' | 'sets' | 'reps';

/**
 * Validates a model answer against request constraints and catalogue rules.
 * Do not use this as a JSON parser; validate transport payloads before calling.
 */
export function checkModelPlan(
  answer: PlanAnswer,
  request: PlanRequest,
  exercises: readonly Exercise[] = EXERCISES,
): { ok: true } | { ok: false; reason: PlanCheckFailure } {
  const allowed = new Set(request.allowedExerciseIds);
  const soreAreas = new Set(request.soreAreas);
  const chosenDays = new Set(request.days);
  const expectedDays = usedDays(request.days).length;
  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise] as const));

  for (let weekIndex = 0; weekIndex < answer.weeks.length; weekIndex += 1) {
    const week = answer.weeks[weekIndex];
    if (week.week !== weekIndex + 1) return { ok: false, reason: 'days' };
    if (week.days.length !== expectedDays) return { ok: false, reason: 'days' };

    const weekDays = new Set<string>();
    for (const day of week.days) {
      if (!chosenDays.has(day.weekDay) || weekDays.has(day.weekDay)) return { ok: false, reason: 'days' };
      weekDays.add(day.weekDay);

      const dayIds = new Set<string>();
      for (const exercise of day.exercises) {
        if (!allowed.has(exercise.exerciseId)) return { ok: false, reason: 'unknown-id' };

        const fromCatalogue = byId.get(exercise.exerciseId);
        if (fromCatalogue === undefined) return { ok: false, reason: 'unknown-id' };
        if (fromCatalogue.soreAreas.some((area) => soreAreas.has(area))) return { ok: false, reason: 'sore-area' };

        if (dayIds.has(exercise.exerciseId)) return { ok: false, reason: 'duplicate' };
        dayIds.add(exercise.exerciseId);

        if (exercise.sets < PLAN_SETS.min || exercise.sets > PLAN_SETS.max) return { ok: false, reason: 'sets' };
        if (
          exercise.repMin < PLAN_REPS.min ||
          exercise.repMin > PLAN_REPS.max ||
          exercise.repMax < PLAN_REPS.min ||
          exercise.repMax > PLAN_REPS.max ||
          exercise.repMin > exercise.repMax
        ) {
          return { ok: false, reason: 'reps' };
        }
      }
    }
  }

  return { ok: true };
}

/**
 * Maps a validated model answer to a ready stored plan content.
 * Do not use with unchecked answers: missing catalogue ids throw RangeError.
 */
export function planFromModel(
  answer: PlanAnswer,
  profile: Profile,
  lastWeights: ReadonlyMap<string, number>,
  today: Date,
  exercises: readonly Exercise[] = EXERCISES,
): Extract<PlanContent, { status: 'ready' }> {
  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise] as const));
  const days = usedDays(profile.days);

  return {
    status: 'ready',
    startDate: nextTrainingDate(days, today),
    explanation: answer.explanation,
    weeks: answer.weeks.map((week) => {
      if (week.week < 1 || week.week > 4) throw new RangeError(`Unknown week number: ${week.week}`);
      const weekNumber = week.week as PlanWeekNumber;
      return {
        week: weekNumber,
        intro: INTRO_WEEKS.includes(weekNumber),
        days: week.days.map((day, index) => ({
          weekDay: day.weekDay,
          // WHY: plan step 5 - model payload has no template-title key; day titles are index-based labels.
          title: `День ${index + 1}`,
          exercises: day.exercises.map((exercise) => {
            const fromCatalogue = byId.get(exercise.exerciseId);
            if (fromCatalogue === undefined) throw new RangeError(`Unknown exercise id: ${exercise.exerciseId}`);
            return {
              exerciseId: exercise.exerciseId,
              name: fromCatalogue.name,
              weightKg: lastWeights.get(exercise.exerciseId) ?? fromCatalogue.startingWeightKg,
              sets: exercise.sets,
              reps: exercise.repMin,
              repRange: { min: exercise.repMin, max: exercise.repMax },
              restSeconds: exercise.restSeconds,
            };
          }),
        })),
      };
    }),
  };
}
