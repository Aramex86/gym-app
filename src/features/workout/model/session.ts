/* features/workout/model/session — pure rules of one workout session (FSAA features layer).
   No storage, no React, no clock: time is always an argument. No function changes its input. */
import { localDateKey } from '@entities/body-weight';
import { EXERCISES } from '@entities/exercise';
import { planDayDate, type StoredPlan } from '@entities/plan';
import {
  WORKOUT_SCHEMA_VERSION,
  type StoredWorkout,
  type WorkoutExercise,
  type WorkoutRest,
  type WorkoutSet,
} from '@entities/workout';
import { FALLBACK_WEIGHT_STEP_KG } from '../config/copy';
import { DEFAULT_RATING, type Rating } from '../config/ratingScale';
import { REST_SECONDS } from '../config/rest';

/** Values of the set being entered. */
export interface SetDraft {
  weightKg: number | null;
  reps: number;
  rating: Rating;
}

/** What the screen shows at start. `new` is built for today and NOT saved. */
export type WorkoutPick =
  | { kind: 'continue'; workout: StoredWorkout }
  | { kind: 'new'; workout: StoredWorkout }
  | { kind: 'broken' }
  | { kind: 'none' };

/** Derived view of one exercise of a workout. */
export interface ExerciseState {
  exercise: WorkoutExercise;
  index: number;
  /** setIndex = index in workout.sets; number counts from 1. */
  done: { setIndex: number; number: number; set: WorkoutSet }[];
  left: number;
  closed: boolean;
  prefill: SetDraft;
}

type ReadyPlan = Extract<StoredPlan, { status: 'ready' }>;

function buildNew(plan: ReadyPlan, now: Date): StoredWorkout | null {
  const today = localDateKey(now);
  for (const week of plan.weeks) {
    for (const day of week.days) {
      if (planDayDate(plan.startDate, week.week, day.weekDay) !== today) continue;
      if (day.exercises.length === 0) return null;
      const exercises: WorkoutExercise[] = day.exercises.map((e) => {
        const step = EXERCISES.find((c) => c.id === e.exerciseId)?.weightStepKg;
        const fallback = e.weightKg === null ? null : FALLBACK_WEIGHT_STEP_KG;
        return {
          exerciseId: e.exerciseId,
          name: e.name,
          weightKg: e.weightKg,
          sets: e.sets,
          reps: e.reps,
          repRange: { ...e.repRange },
          weightStepKg: step === undefined ? fallback : step,
          pain: false,
        };
      });
      return {
        schemaVersion: WORKOUT_SCHEMA_VERSION,
        id: `w-${now.getTime()}`,
        date: today,
        planDay: {
          planVersion: plan.version,
          week: week.week,
          weekDay: day.weekDay,
          title: day.title,
          exerciseIds: exercises.map((e) => e.exerciseId),
        },
        sets: [],
        comment: '',
        state: 'active',
        exercises,
        startedAt: now.getTime(),
        rest: null,
        currentExerciseId: exercises[0]!.exerciseId,
      };
    }
  }
  return null;
}

/**
 * Chooses what the workout screen opens: the latest unfinished record, a new one for today, or nothing.
 * @param plan newest stored plan or null
 * @param workouts all stored workouts
 * @param now the clock, passed in
 * Not for saving: a `new` workout is only built here.
 */
export function pickWorkout(
  plan: StoredPlan | null,
  workouts: readonly StoredWorkout[],
  now: Date,
): WorkoutPick {
  const active = workouts
    .filter((w) => w.state === 'active')
    .sort((a, b) => (a.date === b.date ? a.id.localeCompare(b.id) : a.date.localeCompare(b.date)))
    .pop();
  if (active) {
    return active.exercises.length === 0
      ? { kind: 'broken' }
      : { kind: 'continue', workout: active };
  }
  const today = localDateKey(now);
  if (!plan || plan.status !== 'ready') return { kind: 'none' };
  if (workouts.some((w) => w.date === today && (w.state === 'finished' || w.state === 'reviewed'))) {
    return { kind: 'none' };
  }
  const workout = buildNew(plan, now);
  return workout ? { kind: 'new', workout } : { kind: 'none' };
}

/**
 * Derived state of the exercise at `index`.
 * @param workout the workout
 * @param index position in workout.exercises (must exist)
 */
export function exerciseState(workout: StoredWorkout, index: number): ExerciseState {
  const exercise = workout.exercises[index]!;
  const done: ExerciseState['done'] = [];
  workout.sets.forEach((set, setIndex) => {
    if (set.exerciseId === exercise.exerciseId) {
      done.push({ setIndex, number: done.length + 1, set });
    }
  });
  const left = exercise.pain ? 0 : Math.max(0, exercise.sets - done.length);
  const last = done[done.length - 1];
  return {
    exercise,
    index,
    done,
    left,
    closed: left === 0,
    prefill: {
      weightKg: last ? last.set.weightKg : exercise.weightKg,
      reps: exercise.reps,
      rating: DEFAULT_RATING,
    },
  };
}

/**
 * Key of the open-set draft: the screen resets the draft to `prefill` when it changes.
 * Covers the exercise, the done count and the prefill itself, so a corrected weight reaches the open set.
 * @param state result of `exerciseState`
 */
export function draftKey(state: ExerciseState): string {
  return `${state.index}:${state.done.length}:${state.prefill.weightKg}:${state.prefill.reps}`;
}

/** Index of currentExerciseId, 0 when not found. */
export function currentIndex(workout: StoredWorkout): number {
  return Math.max(
    0,
    workout.exercises.findIndex((e) => e.exerciseId === workout.currentExerciseId),
  );
}

/** True once a set is done or pain is marked. */
export function isStarted(workout: StoredWorkout): boolean {
  return workout.sets.length > 0 || workout.exercises.some((e) => e.pain);
}

/**
 * Adds a done set and starts the rest when sets are still left.
 * @throws RangeError when the exercise is closed
 */
export function finishSet(
  w: StoredWorkout,
  index: number,
  draft: SetDraft,
  nowMs: number,
): StoredWorkout {
  const state = exerciseState(w, index);
  if (state.closed) throw new RangeError('exercise is closed');
  const exerciseId = state.exercise.exerciseId;
  const set: WorkoutSet = {
    exerciseId,
    weightKg: draft.weightKg,
    reps: draft.reps,
    rating: draft.rating,
    pain: false,
  };
  return {
    ...w,
    sets: [...w.sets, set],
    currentExerciseId: exerciseId,
    rest:
      state.left > 1 ? { endsAt: nowMs + REST_SECONDS * 1000, totalSeconds: REST_SECONDS } : null,
  };
}

/** Replaces weight, reps and rating of one done set; nothing else changes. */
export function correctSet(w: StoredWorkout, setIndex: number, draft: SetDraft): StoredWorkout {
  return {
    ...w,
    sets: w.sets.map((s, i) =>
      i === setIndex
        ? { ...s, weightKg: draft.weightKg, reps: draft.reps, rating: draft.rating }
        : s,
    ),
  };
}

/** Flips "Болит" of an exercise; also marks its sets and makes it current. Pain on stops the rest. */
export function togglePain(w: StoredWorkout, index: number): StoredWorkout {
  const target = w.exercises[index]!;
  const pain = !target.pain;
  return {
    ...w,
    exercises: w.exercises.map((e, i) => (i === index ? { ...e, pain } : e)),
    sets: w.sets.map((s) => (s.exerciseId === target.exerciseId ? { ...s, pain } : s)),
    currentExerciseId: target.exerciseId,
    rest: pain ? null : w.rest,
  };
}

/** Adds seconds to the running rest; does nothing without a rest. */
export function extendRest(w: StoredWorkout, seconds: number): StoredWorkout {
  if (!w.rest) return w;
  return {
    ...w,
    rest: { endsAt: w.rest.endsAt + seconds * 1000, totalSeconds: w.rest.totalSeconds + seconds },
  };
}

/** Drops the rest that ends at `endsAt`. A newer rest stays: an old timer must not end it. */
export function clearRest(w: StoredWorkout, endsAt: number | null): StoredWorkout {
  return w.rest && w.rest.endsAt === endsAt ? { ...w, rest: null } : w;
}

/** Makes the exercise at `index` current. The rest timer stays. */
export function moveTo(w: StoredWorkout, index: number): StoredWorkout {
  return { ...w, currentExerciseId: w.exercises[index]!.exerciseId };
}

/** The rest while it still runs (endsAt > nowMs), else null. */
export function activeRest(w: StoredWorkout, nowMs: number): WorkoutRest | null {
  return w.rest && w.rest.endsAt > nowMs ? w.rest : null;
}

/** Where "next exercise" leads from `index`: the next one, or on the last the first open one before it; null = none. */
export function nextTarget(w: StoredWorkout, index: number): number | null {
  const last = w.exercises.length - 1;
  if (index < last) return index + 1;
  for (let i = 0; i < last; i += 1) {
    if (exerciseState(w, i).left > 0) return i;
  }
  return null;
}

/** Progress bar segments: the segment of `index` is current, other closed ones done, the rest todo. */
export function progressSegments(
  w: StoredWorkout,
  index: number,
): { state: 'done' | 'current' | 'todo'; share: number }[] {
  return w.exercises.map((_, i) => {
    const s = exerciseState(w, i);
    if (i === index) {
      return { state: 'current', share: s.closed ? 1 : s.done.length / s.exercise.sets };
    }
    return s.closed ? { state: 'done', share: 1 } : { state: 'todo', share: 0 };
  });
}

/** True when any exercise still has sets left. */
export function hasSetsLeft(w: StoredWorkout): boolean {
  return w.exercises.some((_, i) => exerciseState(w, i).left > 0);
}

/** Whole minutes since the start; null without a start or when continued on a later day. */
export function elapsedMinutes(w: StoredWorkout, now: Date): number | null {
  if (w.startedAt === null || localDateKey(now) !== w.date) return null;
  return Math.floor((now.getTime() - w.startedAt) / 60000);
}
