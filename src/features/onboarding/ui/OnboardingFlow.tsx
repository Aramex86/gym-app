import { ONBOARDING_COPY } from '../config/copy';
import { LAST_BUILT_STEP, TOTAL_STEPS } from '../config/ranges';
import { bodyValues, breakValues, canLeaveGoal, nextStep, prevStep } from '../model/flow';
import { useOnboardingDraft } from '../model/useOnboardingDraft';
import { BodyStep } from './BodyStep';
import { BreakStep } from './BreakStep';
import { GoalStep } from './GoalStep';
import { StepLayout } from './StepLayout';

/* features/onboarding/ui — the onboarding as a whole: loads the saved draft, shows the
   step it names, saves every answer at once. */

/** The route content of /onboarding. Not for use inside another screen. */
export function OnboardingFlow() {
  const { state, answer, go } = useOnboardingDraft();

  if (state.status === 'loading') return null;
  if (state.status === 'load-error') {
    // WHY: no step is shown, so an empty draft can never overwrite the stored answers.
    return <p role="alert">{ONBOARDING_COPY.loadError}</p>;
  }

  const { draft, saveError } = state;
  const error = saveError ? ONBOARDING_COPY.saveError : null;

  if (draft.step > LAST_BUILT_STEP) {
    // Placeholder until task 06 builds steps 4-6; it never claims the onboarding is finished.
    return (
      <StepLayout
        step={draft.step}
        total={TOTAL_STEPS}
        onBack={() => void go(prevStep(draft.step))}
        title={ONBOARDING_COPY.laterSteps}
        hint=""
        nextLabel={ONBOARDING_COPY.next}
        nextDisabled
        onNext={() => {}}
        error={error}
      />
    );
  }

  switch (draft.step) {
    case 1:
      return (
        <GoalStep
          value={draft.goal}
          onChange={(goal) => answer({ goal })}
          onNext={() => {
            if (canLeaveGoal(draft)) void go(nextStep(1));
          }}
          error={error}
        />
      );
    case 2:
      return (
        <BodyStep
          {...bodyValues(draft)}
          onChange={answer}
          onBack={() => void go(prevStep(draft.step))}
          // WHY: plan step 11 - "Дальше" saves the 3 shown values even if untouched, so the weight exists after screen 2.
          onNext={() => void go(nextStep(draft.step), bodyValues(draft))}
          error={error}
        />
      );
    default:
      return (
        <BreakStep
          {...breakValues(draft)}
          onChange={answer}
          onBack={() => void go(prevStep(draft.step))}
          onNext={() => void go(nextStep(draft.step), breakValues(draft))}
          error={error}
        />
      );
  }
}
