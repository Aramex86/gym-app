/* features/plan/model/view — what the plan screen shows, as pure rules plus one read (FSAA feature
   model). Never generates a plan: generation happens only at "Составить план". */
import type { Storage } from '@shared/libs/storage';
import { currentWeek, readCurrentPlan, type PlanWeek, type PlanWeekNumber, type StoredPlan } from '@entities/plan';
import { PLAN_COPY } from '../config/copy';

/** Subtitle of the selected week: intro week -> introSubtitle; selected === current -> currentSubtitle; else otherSubtitle. */
export function weekSubtitle(week: PlanWeek, current: PlanWeekNumber): string {
  if (week.intro) return PLAN_COPY.introSubtitle;
  return week.week === current ? PLAN_COPY.currentSubtitle(week.week) : PLAN_COPY.otherSubtitle(week.week);
}

/** One open card: tapping the open one closes it (null), tapping another opens it. */
export function toggleCard(open: number | null, index: number): number | null {
  return open === index ? null : index;
}

/** What the screen is in. */
export type PlanScreenState =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'missing' }
  | { kind: 'not-enough' }
  | { kind: 'ready'; plan: StoredPlan & { status: 'ready' }; current: PlanWeekNumber };

/** Reads the stored plan, never generates one. A read error is 'error', no plan is 'missing'.
    @param storage defaults to the app storage
    @param now the moment that picks the current week */
export async function loadPlanScreen(
  storage?: Storage,
  now: Date = new Date(),
): Promise<Exclude<PlanScreenState, { kind: 'loading' }>> {
  try {
    const plan = await readCurrentPlan(storage);
    if (plan === null) return { kind: 'missing' };
    if (plan.status === 'not-enough') return { kind: 'not-enough' };
    return { kind: 'ready', plan, current: currentWeek(plan.startDate, now) };
  } catch {
    return { kind: 'error' };
  }
}
