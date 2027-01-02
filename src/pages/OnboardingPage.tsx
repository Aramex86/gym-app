import type { ModelPlanFlowProps } from '@features/model-plan';
import { ModelPlanFlow } from '@features/model-plan';
import { PlanBoard } from '@features/plan';
import { OnboardingFlow } from '@features/onboarding';

/* pages/OnboardingPage — the Onboarding screen. Thin: the flow lives in features/onboarding.
   No bottom menu here. */

const ModelPlan = (p: Omit<ModelPlanFlowProps, 'preview'>) => (
  <ModelPlanFlow {...p} preview={(c) => <PlanBoard plan={c} current={1} />} />
);

/** Page-level composition of onboarding without additional page logic. */
export function OnboardingPage() {
  return (
    <main>
      <OnboardingFlow ModelPlan={ModelPlan} />
    </main>
  );
}
