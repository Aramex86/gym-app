/* features/onboarding/model/useProfileStatus — hook for OnboardingGate. */
import { useEffect, useState } from 'react';
import type { ProfileStatus } from './flow';
import { loadProfileStatus } from './load';

/** 'loading' first, then the result of loadProfileStatus(). Reads once on mount. */
export function useProfileStatus(): ProfileStatus {
  const [status, setStatus] = useState<ProfileStatus>('loading');
  useEffect(() => {
    let alive = true;
    void loadProfileStatus().then((result) => {
      if (alive) setStatus(result);
    });
    return () => {
      alive = false;
    };
  }, []);
  return status;
}
