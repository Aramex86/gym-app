/* features/today/model/load — reads the stored data and picks the state of the Today screen
   (FSAA features layer). Data access goes through entity apis only. */
import type { Storage } from '@shared/libs/storage';
import { readCurrentPlan } from '@entities/plan';
import { readProfile } from '@entities/profile';
import { listWorkouts } from '@entities/workout';
import { buildToday, type TodayScreen } from './today';

export type TodayState =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'missing' }
  | { kind: 'ready'; screen: TodayScreen };

/** Reads plan, profile and workouts and builds the screen. No plan or no profile -> 'missing'.
    Any thrown error (read, migration, bad date) -> 'error': a failed read is never a rest day.
    @param storage defaults to the app storage
    @param now the phone clock */
export async function loadToday(
  storage?: Storage,
  now: Date = new Date(),
): Promise<Exclude<TodayState, { kind: 'loading' }>> {
  try {
    const plan = await readCurrentPlan(storage);
    const profile = await readProfile(storage);
    const workouts = await listWorkouts(storage);
    if (plan === null || profile === null) return { kind: 'missing' };
    return { kind: 'ready', screen: buildToday({ plan, minutes: profile.minutes, workouts, today: now }) };
  } catch {
    return { kind: 'error' };
  }
}
