/* features/workout/config/rest — rest between sets, in seconds. */
export const REST_SECONDS = 90;
export const REST_EXTRA_SECONDS = 30;

/** Seconds left. Counted from the end time, so it stays right after the phone was locked. */
export function secondsLeft(endsAt: number, now: number): number {
  return Math.max(0, Math.ceil((endsAt - now) / 1000));
}
