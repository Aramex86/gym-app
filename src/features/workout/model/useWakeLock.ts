/* features/workout/model/useWakeLock — keeps the screen on during a workout (FSAA features model).
   Browser API only; no storage, no UI. */
import { useEffect } from 'react';

/**
 * Holds a screen wake lock while `on` is true, where the browser allows it.
 * Requests again when the page becomes visible (the browser drops the lock when hidden).
 * A rejected request is ignored on purpose: nothing on screen claims the lock is on.
 * @param on true while the lock should be held
 */
export function useWakeLock(on: boolean): void {
  useEffect(() => {
    if (!on || typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
    let sentinel: WakeLockSentinel | null = null;
    let alive = true;
    const request = () => {
      navigator.wakeLock.request('screen').then(
        (s) => {
          if (!alive) void s.release().catch(() => undefined);
          else sentinel = s;
        },
        () => undefined,
      );
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') request();
    };
    request();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', onVisible);
      void sentinel?.release().catch(() => undefined);
    };
  }, [on]);
}
