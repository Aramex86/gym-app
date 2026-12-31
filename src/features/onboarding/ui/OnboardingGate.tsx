import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { ONBOARDING_COPY } from '../config/copy';
import { gateView } from '../model/flow';
import { useProfileStatus } from '../model/useProfileStatus';

/* features/onboarding/ui — guard of the four main screens: without a finished profile
   the user goes to the onboarding. */

export interface OnboardingGateProps {
  children: ReactNode;
}

/** Wrap a main screen. Not for /profile, /workout, /review or the onboarding itself. */
export function OnboardingGate({ children }: OnboardingGateProps) {
  const view = gateView(useProfileStatus());
  switch (view) {
    case 'wait':
      return null;
    case 'redirect':
      return <Navigate to="/onboarding" replace />;
    case 'summary':
      return <Navigate to="/onboarding?step=6" replace />;
    case 'error':
      // WHY: a read error is not "no profile"; sending the user to the onboarding could overwrite answers.
      return <p role="alert">{ONBOARDING_COPY.gateError}</p>;
    case 'show':
      return <>{children}</>;
  }
}
