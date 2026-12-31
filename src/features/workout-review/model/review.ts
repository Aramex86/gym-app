/* features/workout-review/model/review — load and accept of the review (FSAA features model).
   Reads and writes only through entity APIs; no UI. */
import {
  readCurrentPlan,
  savePlanVersion,
  type PlanContent,
  type StoredPlan,
} from '@entities/plan';
import { listWorkouts, saveWorkout, workoutEntry, type StoredWorkout } from '@entities/workout';
import type { Storage } from '@shared/libs/storage';
import { applyRows, buildRows, hasLaterDay, type ReviewRow } from './changes';

/** What the review screen renders from; `none` = nothing to review (go to Today). */
export type ReviewState =
  | { kind: 'loading' }
  | { kind: 'none' }
  | { kind: 'error' }
  | { kind: 'ready'; workout: StoredWorkout; plan: StoredPlan; rows: ReviewRow[]; lastOfPlan: boolean; planIsNewer: boolean };

function isPlanNewer(plan: StoredPlan, workout: StoredWorkout): boolean {
  return plan.version !== workout.planDay.planVersion;
}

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
    // WHY: owner decision A (2026-12-31) - a plan made while this workout was unfinished stays untouched.
    const planIsNewer = isPlanNewer(plan, active);
    return {
      kind: 'ready',
      workout: active,
      plan,
      rows: planIsNewer ? [] : buildRows(active, workouts),
      lastOfPlan: !planIsNewer && !hasLaterDay(plan, active.date),
      planIsNewer,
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
  const finished: StoredWorkout = { ...workout, state: 'finished', rest: null };
  // WHY: owner decision A - with a newer plan, "Принять" only finishes the workout; no plan version is written.
  if (isPlanNewer(plan, workout)) {
    await saveWorkout(finished, storage);
    return;
  }
  const chosen = rows.filter((row) => row.kind !== null && accepted.has(row.exerciseId));
  const content: PlanContent =
    plan.status === 'ready' ? applyRows(plan, workout.date, chosen) : { status: 'not-enough' };
  await savePlanVersion(content, plan.basis, [workoutEntry(finished)], storage, now);
}
