/* features/workout-review/model/changes — pure review decisions (FSAA features model).
   Turns a finished workout into one row per exercise and applies accepted rows to later plan days.
   No storage, no clock, no React. */
import { planDayDate, type PlanContent, type StoredPlan } from '@entities/plan';
import {
  getWorkingWeightKg,
  recommendNextExercise,
  type StoredWorkout,
  type WorkoutExercise,
  type WorkoutSet,
} from '@entities/workout';
import type { ChangeKind } from '../config/changeKinds';
import { REVIEW_COPY } from '../config/copy';

/** One line of the review: what the plan line becomes. `kind` null = nothing to apply, no check. */
export interface ReviewRow {
  exerciseId: string;
  name: string;
  text: string;
  kind: ChangeKind | null;
  next: { weightKg: number | null; reps: number } | null;
}

const DEFAULT_STEP_KG = 2.5;
const HARD_RATING = 4.5;

const mean = (values: readonly number[]): number =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

/** Most frequent reps; a tie takes the lower. */
function modalReps(sets: readonly WorkoutSet[]): number {
  const counts = new Map<number, number>();
  for (const s of sets) counts.set(s.reps, (counts.get(s.reps) ?? 0) + 1);
  let best = sets[0].reps;
  let bestCount = 0;
  for (const [reps, count] of counts) {
    if (count > bestCount || (count === bestCount && reps < best)) {
      best = reps;
      bestCount = count;
    }
  }
  return best;
}

/** True when the newest earlier workout with this exercise was hard (rating >= 4.5 or missed reps). */
function previousWasHard(
  exerciseId: string,
  workout: StoredWorkout,
  history: readonly StoredWorkout[],
): boolean {
  let previous: StoredWorkout | null = null;
  for (const h of history) {
    if (h.id === workout.id || h.state === 'active') continue;
    if (!h.sets.some((s) => s.exerciseId === exerciseId)) continue;
    if (previous === null || h.date.localeCompare(previous.date) >= 0) previous = h;
  }
  if (previous === null) return false;
  const sets = previous.sets.filter((s) => s.exerciseId === exerciseId);
  if (mean(sets.map((s) => s.rating)) >= HARD_RATING) return true;
  const planned = previous.exercises.find((x) => x.exerciseId === exerciseId);
  return planned !== undefined && sets.some((s) => s.reps < planned.reps);
}

function buildRow(
  e: WorkoutExercise,
  workout: StoredWorkout,
  history: readonly StoredWorkout[],
): ReviewRow {
  const base = { exerciseId: e.exerciseId, name: e.name };
  const sets = workout.sets.filter((s) => s.exerciseId === e.exerciseId);
  if (sets.length === 0) {
    return { ...base, text: e.pain ? REVIEW_COPY.pain : REVIEW_COPY.noChange, kind: null, next: null };
  }

  const step = e.weightStepKg ?? DEFAULT_STEP_KG;
  const weights = sets.map((s) => s.weightKg);
  const weighted = e.weightKg !== null && weights.every((w) => w !== null);
  const setWeights = weighted ? (weights as number[]) : [];
  const doneW = weighted ? getWorkingWeightKg(setWeights) : null;
  const doneReps = modalReps(weighted ? sets.filter((s) => s.weightKg === doneW) : sets);
  // WHY: a line that is not weighted keeps its planned weight; only reps move.
  const keepW = e.weightKg;

  if (e.pain) {
    const nextW =
      doneW !== null && e.weightKg !== null
        ? Math.min(e.weightKg, Math.max(step, Math.min(e.weightKg, doneW)))
        : keepW;
    // WHY: owner decision (2026-12-31) - a set with 0 reps must not plan 0 reps.
    const nextR = Math.max(1, Math.min(e.reps, doneReps));
    if (nextW === e.weightKg && nextR === e.reps) {
      return { ...base, text: REVIEW_COPY.pain, kind: null, next: null };
    }
    return { ...base, text: REVIEW_COPY.pain, kind: 'swap', next: { weightKg: nextW, reps: nextR } };
  }

  const r = recommendNextExercise({
    setWeightsKg: setWeights,
    weightStepKg: weighted ? step : null,
    // WHY: owner decision (2026-12-31) - missed reps never lower the planned reps.
    reps: Math.max(e.reps, doneReps),
    repRange: e.repRange,
    averageRating: mean(sets.map((s) => s.rating)),
    missedReps: sets.some((s) => s.reps < e.reps),
    previousWorkoutWasHard: previousWasHard(e.exerciseId, workout, history),
    workoutWeek: workout.planDay.week,
    pain: false,
  });
  const nextW = !weighted || r.weightKg === null ? keepW : Math.max(step, r.weightKg);
  const nextR = r.reps;
  const next = { weightKg: nextW, reps: nextR };
  if (weighted && e.weightKg !== null && nextW !== null && nextW !== e.weightKg) {
    return { ...base, text: REVIEW_COPY.weight(e.weightKg, nextW), kind: 'weight', next };
  }
  if (nextR !== e.reps) {
    return { ...base, text: REVIEW_COPY.reps(e.reps, nextR), kind: 'reps', next };
  }
  return { ...base, text: REVIEW_COPY.noChange, kind: null, next: null };
}

/**
 * One review row per exercise of the workout, in order.
 * @param workout the active workout; only its finished sets count
 * @param history all stored workouts (used for the "previous workout was hard" check)
 */
export function buildRows(workout: StoredWorkout, history: readonly StoredWorkout[]): ReviewRow[] {
  return workout.exercises.map((e) => buildRow(e, workout, history));
}

/**
 * Plan content with the given rows applied to every day dated after `workoutDate`.
 * Earlier days and the start date stay. A 'swap' row never raises weight or reps.
 * Not for a `not-enough` plan: the caller keeps that content as it is.
 * @param rows only the rows the person accepted
 */
export function applyRows(
  plan: StoredPlan & { status: 'ready' },
  workoutDate: string,
  rows: readonly ReviewRow[],
): PlanContent {
  // WHY: plan step 15 - copy every line by hand; structuredClone keeps lines that two days share, so one edit would hit an earlier day too.
  const weeks = plan.weeks.map((wk) => ({
    ...wk,
    days: wk.days.map((d) => ({
      ...d,
      exercises: d.exercises.map((line) => ({ ...line, repRange: { ...line.repRange } })),
    })),
  }));
  const byId = new Map(rows.map((row) => [row.exerciseId, row]));
  for (const wk of weeks) {
    for (const d of wk.days) {
      if (planDayDate(plan.startDate, wk.week, d.weekDay) <= workoutDate) continue;
      for (const line of d.exercises) {
        const row = byId.get(line.exerciseId);
        if (row === undefined || row.kind === null || row.next === null) continue;
        if (row.kind === 'swap') {
          line.weightKg =
            line.weightKg === null || row.next.weightKg === null
              ? line.weightKg
              : Math.min(line.weightKg, row.next.weightKg);
          line.reps = Math.min(line.reps, row.next.reps);
        } else {
          line.weightKg = row.next.weightKg;
          line.reps = row.next.reps;
        }
      }
    }
  }
  return { status: 'ready', startDate: plan.startDate, weeks };
}

/** True when any plan day is dated after `workoutDate`; a `not-enough` plan has none. */
export function hasLaterDay(plan: StoredPlan, workoutDate: string): boolean {
  if (plan.status !== 'ready') return false;
  return plan.weeks.some((wk) =>
    wk.days.some((d) => planDayDate(plan.startDate, wk.week, d.weekDay) > workoutDate),
  );
}
