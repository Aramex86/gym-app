/* features/install/model — React hook that wires the update controller (FSAA features layer). */
import { useCallback, useEffect, useRef, useState } from 'react';
import { createUpdateController } from './updateController';
import type { SwContainer, UpdateState } from './updateController';

/**
 * Registers the service worker and exposes the update state.
 * @returns `state` (stays 'idle' outside production or without service-worker support) and `applyUpdate`.
 * Not for tests of the controller itself: use createUpdateController directly.
 */
export function useAppUpdate(): { state: UpdateState; applyUpdate: () => void } {
  const [state, setState] = useState<UpdateState>('idle');
  const controllerRef = useRef<ReturnType<typeof createUpdateController> | null>(null);

  useEffect(() => {
    if (!(import.meta.env.PROD && typeof navigator !== 'undefined' && 'serviceWorker' in navigator)) {
      return undefined;
    }
    const controller = createUpdateController({
      container: navigator.serviceWorker as unknown as SwContainer,
      reload: () => window.location.reload(),
      onChange: setState,
      warn: console.warn,
    });
    controllerRef.current = controller;
    void controller.start();
    const onVisible = () => {
      if (document.visibilityState === 'visible') controller.checkNow();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      controller.stop();
      controllerRef.current = null;
    };
  }, []);

  const applyUpdate = useCallback(() => controllerRef.current?.applyUpdate(), []);
  return { state, applyUpdate };
}
