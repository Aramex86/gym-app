import { PlanView } from '@features/plan';
import { MainScreen, PROFILE_ACTION } from './MainScreen';

/* pages/PlanPage — the Plan screen: the frame plus the plan feature. */

export function PlanPage() {
  return (
    <MainScreen title="План" action={PROFILE_ACTION}>
      <PlanView />
    </MainScreen>
  );
}
