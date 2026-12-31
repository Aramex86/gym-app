/* entities/plan/templates — the ready workout templates and the tables of the
   card (FSAA entities layer). Pure data: generate.ts fills the slots. */

import type { MuscleGroup, RepRange } from '@entities/exercise';
import type { Goal } from '@entities/profile';
import type { PlanWeekNumber } from './types';

/** One workout: a title and 10 slots; a slot is the muscle group of one exercise. */
export interface WorkoutTemplate {
  title: string;
  /** Always 10 slots. */
  slots: readonly MuscleGroup[];
}

/** Templates by workouts per week. Key 4 is also used for 5-7 chosen days. */
export const PLAN_TEMPLATES: Readonly<Record<1 | 2 | 3 | 4, readonly WorkoutTemplate[]>> = {
  1: [
    {
      title: 'Всё тело',
      slots: ['quadriceps', 'chest', 'back', 'hamstrings', 'shoulders', 'glutes', 'core', 'biceps', 'triceps', 'calves'],
    },
  ],
  2: [
    {
      title: 'Верх тела',
      slots: ['chest', 'back', 'shoulders', 'chest', 'back', 'biceps', 'triceps', 'shoulders', 'core', 'back'],
    },
    {
      title: 'Ноги и пресс',
      slots: ['quadriceps', 'hamstrings', 'glutes', 'quadriceps', 'core', 'calves', 'hamstrings', 'glutes', 'core', 'quadriceps'],
    },
  ],
  3: [
    {
      title: 'Грудь и спина',
      slots: ['back', 'chest', 'back', 'chest', 'back', 'chest', 'shoulders', 'core', 'back', 'chest'],
    },
    {
      title: 'Ноги и пресс',
      slots: ['quadriceps', 'hamstrings', 'glutes', 'quadriceps', 'calves', 'core', 'hamstrings', 'core', 'glutes', 'quadriceps'],
    },
    {
      title: 'Руки и корпус',
      slots: ['biceps', 'triceps', 'shoulders', 'biceps', 'triceps', 'core', 'shoulders', 'core', 'biceps', 'triceps'],
    },
  ],
  4: [
    {
      title: 'Грудь и спина',
      slots: ['back', 'chest', 'back', 'chest', 'back', 'chest', 'shoulders', 'core', 'back', 'chest'],
    },
    {
      title: 'Ноги и пресс',
      slots: ['quadriceps', 'hamstrings', 'glutes', 'quadriceps', 'calves', 'core', 'hamstrings', 'core', 'glutes', 'quadriceps'],
    },
    {
      title: 'Плечи и руки',
      slots: ['shoulders', 'biceps', 'triceps', 'shoulders', 'biceps', 'triceps', 'shoulders', 'biceps', 'triceps', 'core'],
    },
    {
      title: 'Ноги и корпус',
      slots: ['hamstrings', 'quadriceps', 'glutes', 'core', 'hamstrings', 'calves', 'core', 'quadriceps', 'glutes', 'core'],
    },
  ],
};

/** Exercises per workout by session minutes: fill up to max, at least min. */
export const EXERCISE_COUNT: Readonly<Record<45 | 60 | 75 | 90, { min: number; max: number }>> = {
  45: { min: 4, max: 4 },
  60: { min: 5, max: 6 },
  75: { min: 6, max: 7 },
  90: { min: 7, max: 8 },
};

/** Sets and rep range by goal. sets = [first 2 exercises, the rest]. */
export const GOAL_LOAD: Readonly<Record<Goal, { sets: readonly [number, number]; repRange: RepRange }>> = {
  strength: { sets: [5, 5], repRange: { min: 5, max: 6 } },
  mass: { sets: [4, 4], repRange: { min: 8, max: 12 } },
  comeback: { sets: [4, 3], repRange: { min: 10, max: 12 } },
  cut: { sets: [4, 3], repRange: { min: 10, max: 12 } },
};

/** Weeks 1 and 2 are the introduction. */
export const INTRO_WEEKS: readonly PlanWeekNumber[] = [1, 2];
