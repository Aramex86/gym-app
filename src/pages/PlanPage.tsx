import type { ModelPlanFlowProps } from '@features/model-plan';
import { ModelPlanFlow } from '@features/model-plan';
import { PlanBoard, PlanView } from '@features/plan';
import { MainScreen, PROFILE_ACTION } from './MainScreen';

/* pages/PlanPage — the Plan screen: the frame plus the plan feature. */

const ModelPlan = (p: Omit<ModelPlanFlowProps, 'preview'>) => (
  <ModelPlanFlow {...p} preview={(c) => <PlanBoard plan={c} current={1} />} />
);

/** Page-level composition of the plan route inside the main app frame. */
export function PlanPage() {
  return (
    <MainScreen title="План" action={PROFILE_ACTION}>
      <PlanView ModelPlan={ModelPlan} />
    </MainScreen>
  );
}
