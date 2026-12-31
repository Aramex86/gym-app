/* features/workout-review/model/review — load and accept of the review (FSAA features model).
   Reads and writes only through entity APIs; no UI. */
import {
  readCurrentPlan,
  savePlanVersion,
  type PlanContent,
  type StoredPlan,
} from '@entities/plan';
import { listWorkouts, workoutEntry, type StoredWorkout } from '@entities/workout';
import type { Storage } from '@shared/libs/storage';
import { applyRows, buildRows, hasLaterDay, type ReviewRow } from './changes';

/** What the review screen renders from; `none` = nothing to review (go to Today). */
export type ReviewState =
  | { kind: 'loading' }
  | { kind: 'none' }
  | { kind: 'error' }
  | { kind: 'ready'; workout: StoredWorkout; plan: StoredPlan; rows: ReviewRow[]; lastOfPlan: boolean };

/**
 * Reads the active workout and the current plan. Any thrown error gives `error`:
 * a failed read is never "nothing to review".
 * @param storage defaults to the app storage
 */
export async function loadReview(
  storage?: Storage,
): Promise<Exclude<ReviewState, { kind: 'loading' }>> {
  try {
    const [workouts, plan] = await Promise.all([listWorkouts(storage), readCurrentPlan(storage)]);
    const active = [...workouts].reverse().find((w) => w.state === 'active');
    if (active === undefined || plan === null) return { kind: 'none' };
    return {
      kind: 'ready',
      workout: active,
      plan,
      rows: buildRows(active, workouts),
      lastOfPlan: !hasLaterDay(plan, active.date),
    };
  } catch {
    return { kind: 'error' };
  }
}

/**
 * Writes the new plan version and the finished workout in ONE transaction. Rows not in
 * `accepted` do not reach the plan. On rejection it rethrows and the workout stays active.
 * @param accepted exercise ids the person left checked
 * @param storage defaults to the app storage
 * @param now the moment of the press
 */
export async function acceptReview(
  input: {
    workout: StoredWorkout;
    plan: StoredPlan;
    rows: readonly ReviewRow[];
    accepted: ReadonlySet<string>;
  },
  storage?: Storage,
  now?: Date,
): Promise<void> {
  const { workout, plan, rows, accepted } = input;
  const chosen = rows.filter((row) => row.kind !== null && accepted.has(row.exerciseId));
  const content: PlanContent =
    plan.status === 'ready' ? applyRows(plan, workout.date, chosen) : { status: 'not-enough' };
  const finished: StoredWorkout = { ...workout, state: 'finished', rest: null };
  await savePlanVersion(content, plan.basis, [workoutEntry(finished)], storage, now);
}
