/* features/install/model — React hook: ask to keep the data once per app start (FSAA features layer). */
import { useEffect } from 'react';
import { askPersistOnStart } from './startPersist';

let askedThisStart = false;

/**
 * Calls askPersistOnStart once per app start; the result is ignored on purpose (the user sees nothing).
 * Not for a repeat ask: the module guard stops a second call, also under StrictMode's double effect.
 */
export function useStartPersist(): void {
  useEffect(() => {
    if (askedThisStart) return;
    askedThisStart = true;
    void askPersistOnStart();
  }, []);
}
