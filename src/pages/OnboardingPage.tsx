import { OnboardingFlow } from '@features/onboarding';

/* pages/OnboardingPage — the Onboarding screen. Thin: the flow lives in features/onboarding.
   No bottom menu here. */

export function OnboardingPage() {
  return (
    <main>
      <OnboardingFlow />
    </main>
  );
}
