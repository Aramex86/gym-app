/* entities/plan/generate — builds the 4-week plan from the ready templates
   and the exercise catalogue (FSAA entities layer). Pure: no storage, no
   clock except the `today` argument, no model call. */

import { EQUIPMENT, EXERCISES, type Equipment, type Exercise, type MuscleGroup } from '@entities/exercise';
import { GOALS, type Goal, type WeekDay } from '@entities/profile';
import { nextTrainingDate, usedDays } from './schedule';
import { EXERCISE_COUNT, GOAL_LOAD, INTRO_WEEKS, PLAN_TEMPLATES, type WorkoutTemplate } from './templates';
import { PLAN_WEEKS, type PlanContent, type PlanDay, type PlanExercise } from './types';

/** The answers generatePlan reads; a `Profile` fits. */
export interface PlanInput {
  goal: string;
  minutes: number;
  days: readonly WeekDay[];
  equipment: readonly string[];
  soreAreas: readonly string[];
}

/** The first this-many exercises of a workout use the first value of GOAL_LOAD sets. */
const HEAVY_EXERCISES = 2;

// WHY: owner decision A (2026-12-31) - a workout short of its maximum after the
// fixed slots is filled from its own half of the body, never from the other half.
const UPPER_GROUPS: readonly MuscleGroup[] = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'core'];
const LEG_GROUPS: readonly MuscleGroup[] = ['quadriceps', 'hamstrings', 'glutes', 'calves', 'core'];

/** Muscle groups a workout may be filled from: upper half, leg half, or null = any (full-body workout). */
function fillGroups(template: WorkoutTemplate): readonly MuscleGroup[] | null {
  if (template.slots.every((slot) => UPPER_GROUPS.includes(slot))) return UPPER_GROUPS;
  if (template.slots.every((slot) => LEG_GROUPS.includes(slot))) return LEG_GROUPS;
  return null;
}

const isCountKey = (minutes: number): minutes is 45 | 60 | 75 | 90 => minutes in EXERCISE_COUNT;

/** Returns catalogue exercises allowed by equipment and sore areas.
    Body-weight exercises are always allowed even when not listed in input equipment.
    Do not use when you need workout-specific ordering or weekly de-duplication. */
export function allowedExercises(
  input: Pick<PlanInput, 'equipment' | 'soreAreas'>,
  exercises: readonly Exercise[] = EXERCISES,
): Exercise[] {
  const equipment = new Set<Equipment>(['body-weight']);
  for (const item of input.equipment) {
    if ((EQUIPMENT as readonly string[]).includes(item)) equipment.add(item as Equipment);
  }

  return exercises.filter(
    (exercise) =>
      equipment.has(exercise.equipment) && !exercise.soreAreas.some((area) => input.soreAreas.includes(area)),
  );
}

/** Builds the 4 weeks from the template for usedDays(days).length workouts.
    Returns 'not-enough' when any workout stays below the minimum; never a partial plan.
    Throws RangeError on an unknown goal or minutes, or no days (a caller bug).
    @param input answers of the athlete
    @param today the day of the press; the start is the next training day after it
    @param exercises the catalogue; inject only in tests */
export function generatePlan(input: PlanInput, today: Date, exercises: readonly Exercise[] = EXERCISES): PlanContent {
  if (!(GOALS as readonly string[]).includes(input.goal)) throw new RangeError(`unknown goal "${input.goal}"`);
  if (!isCountKey(input.minutes)) throw new RangeError(`unknown session length ${input.minutes}`);
  if (input.days.length === 0) throw new RangeError('generatePlan needs at least one day');

  const load = GOAL_LOAD[input.goal as Goal];
  const count = EXERCISE_COUNT[input.minutes];
  const days = usedDays(input.days);
  const templates = PLAN_TEMPLATES[Math.min(days.length, 4) as 1 | 2 | 3 | 4];
  const allowed = allowedExercises(input, exercises);

  const usedInWeek = new Set<string>();
  const planDays: PlanDay[] = [];
  for (let index = 0; index < templates.length; index += 1) {
    const template = templates[index];
    const chosen: Exercise[] = [];
    for (const slot of template.slots) {
      if (chosen.length >= count.max) break;
      const fits = allowed.filter((e) => e.muscleGroups[0] === slot && !chosen.includes(e));
      const pick = fits.find((e) => !usedInWeek.has(e.id)) ?? fits[0];
      if (pick !== undefined) chosen.push(pick);
    }
    if (chosen.length < count.max) {
      const half = fillGroups(template);
      const extra = allowed.filter((e) => !chosen.includes(e) && (half === null || half.includes(e.muscleGroups[0])));
      // Not yet used earlier in the week first; catalogue order inside each part.
      const ordered = [...extra.filter((e) => !usedInWeek.has(e.id)), ...extra.filter((e) => usedInWeek.has(e.id))];
      chosen.push(...ordered.slice(0, count.max - chosen.length));
    }
    if (chosen.length < count.min) return { status: 'not-enough' };
    for (const exercise of chosen) usedInWeek.add(exercise.id);
    const rows: PlanExercise[] = chosen.map((exercise, i) => ({
      exerciseId: exercise.id,
      name: exercise.name,
      weightKg: exercise.startingWeightKg,
      sets: i < HEAVY_EXERCISES ? load.sets[0] : load.sets[1],
      reps: load.repRange.min,
      repRange: { ...load.repRange },
    }));
    planDays.push({ weekDay: days[index], title: template.title, exercises: rows });
  }

  return {
    status: 'ready',
    startDate: nextTrainingDate(days, today),
    weeks: PLAN_WEEKS.map((week) => ({
      week,
      intro: INTRO_WEEKS.includes(week),
      days: planDays.map((day) => ({
        ...day,
        exercises: day.exercises.map((e) => ({ ...e, repRange: { ...e.repRange } })),
      })),
    })),
  };
}
