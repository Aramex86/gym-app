// Layer: features/install/model — pure rule for where the UpdateBar may show.
import type { UpdateState } from './updateController';

/** The workout paths where the bar never shows (owner decision 2027-01-02). */
export const WORKOUT_PATHS: readonly string[] = ['/workout', '/review'];

/**
 * Decides whether the update bar may be shown.
 * @param pathname current route path; one trailing '/' is ignored, '/' is kept.
 * @param state update controller state; only 'ready', 'updating', 'failed' show.
 * @returns true when the state is visible and the path is not a workout path.
 * Not for prefix matching: only exact paths are blocked.
 */
export function barVisible(pathname: string, state: UpdateState): boolean {
  if (state === 'idle') return false;
  const path = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  return !WORKOUT_PATHS.includes(path);
}
