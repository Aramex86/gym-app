import { useEffect, useState, type ComponentType } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import type { ModelPlanSource } from '@entities/plan';
import { ONBOARDING_COPY } from '../config/copy';
import { finishOnboarding, modelPlanSource } from '../model/finish';
import {
  bodyValues,
  breakValues,
  canLeaveDays,
  canLeaveGoal,
  canLeaveHealth,
  daysValues,
  firstBlockedStep,
  prevStep,
  requestedStep,
  stepAfter,
} from '../model/flow';
import { useOnboardingDraft } from '../model/useOnboardingDraft';
import { BodyStep } from './BodyStep';
import { BreakStep } from './BreakStep';
import { DaysStep } from './DaysStep';
import { GoalStep } from './GoalStep';
import { HealthStep } from './HealthStep';
import { SummaryStep } from './SummaryStep';

/* features/onboarding/ui — the onboarding as a whole: loads the saved draft, shows the
   step it names, saves every answer at once, and on the summary saves the finished profile. */

/** The route content of /onboarding. Not for use inside another screen. */
export interface OnboardingFlowProps {
  /** Optional model-plan flow shown from summary instead of direct save. */
  ModelPlan?: ComponentType<{ source: ModelPlanSource; onDone(): void; onCancel(): void }>;
}

/** The route content of /onboarding. Not for use inside another screen. */
export function OnboardingFlow({ ModelPlan }: OnboardingFlowProps) {
  const { state, answer, go } = useOnboardingDraft();
  const [params, setParams] = useSearchParams();
  // In memory only: true after a summary card was tapped, until the summary is shown again.
  const [fromSummary, setFromSummary] = useState(false);
  const [finishing, setFinishing] = useState<'idle' | 'asking' | 'saving' | 'failed' | 'saved'>('idle');
  const [source, setSource] = useState<ModelPlanSource | null>(null);

  const shown =
    state.status === 'ready' ? (state.draft.step === 6 ? (firstBlockedStep(state.draft) ?? 6) : state.draft.step) : 0;
  useEffect(() => {
    if (shown === 6) setFromSummary(false);
  }, [shown]);

  // WHY: plan 07 assumption 4 - links /onboarding?step=4 and ?step=6 move the draft there once,
  // then the parameter goes away so a later reload does not repeat the jump.
  const search = params.toString();
  useEffect(() => {
    if (state.status !== 'ready') return;
    const wanted = requestedStep(search === '' ? '' : `?${search}`);
    if (wanted === null) return;
    setFromSummary(wanted === 4);
    void go(wanted);
    setParams({}, { replace: true });
  }, [state.status]); // runs once when the draft is ready, not on every later answer

  if (state.status === 'loading') return null;
  if (state.status === 'load-error') {
    // WHY: no step is shown, so an empty draft can never overwrite the stored answers.
    return <p role="alert">{ONBOARDING_COPY.loadError}</p>;
  }
  // The profile is saved: the plan screen takes over (the gate there reads the saved profile).
  if (finishing === 'saved') return <Navigate to="/plan" replace />;

  const { draft, saveError } = state;
  const error = saveError ? ONBOARDING_COPY.saveError : null;
  const back = () => void go(prevStep(shown));
  // "Дальше" after editing from the summary returns to the summary instead of the next step.
  const next = (step: number) => stepAfter(step, fromSummary, draft);

  const finish = async () => {
    if (finishing === 'saving' || finishing === 'asking') return;
    if (ModelPlan !== undefined) {
      setFinishing('asking');
      const nextSource = await modelPlanSource(draft);
      if (nextSource === null) {
        setFinishing('failed');
        return;
      }
      setSource(nextSource);
      return;
    }
    setFinishing('saving');
    const result = await finishOnboarding(draft);
    setFinishing(result === 'saved' ? 'saved' : result === 'failed' ? 'failed' : 'idle');
  };

  // WHY: plan 06 step 12 - every Back/"Дальше" uses the SHOWN step, which can differ from draft.step
  // when the summary is replaced by the first unanswered step.
  switch (shown) {
    case 1:
      return (
        <GoalStep
          value={draft.goal}
          onChange={(goal) => answer({ goal })}
          onNext={() => {
            if (canLeaveGoal(draft)) void go(next(1));
          }}
          error={error}
        />
      );
    case 2:
      return (
        <BodyStep
          {...bodyValues(draft)}
          onChange={answer}
          onBack={back}
          // WHY: plan step 11 - "Дальше" saves the 3 shown values even if untouched, so the weight exists after screen 2.
          onNext={() => void go(next(2), bodyValues(draft))}
          error={error}
        />
      );
    case 3:
      return (
        <BreakStep
          {...breakValues(draft)}
          onChange={answer}
          onBack={back}
          onNext={() => void go(next(3), breakValues(draft))}
          error={error}
        />
      );
    case 4:
      return (
        <DaysStep
          {...daysValues(draft)}
          onChange={answer}
          onBack={back}
          onNext={() => {
            if (canLeaveDays(draft)) void go(next(4), daysValues(draft));
          }}
          error={error}
        />
      );
    case 5:
      return (
        <HealthStep
          soreAreas={draft.soreAreas}
          doctorFlags={draft.doctorFlags}
          doctorConfirmed={draft.doctorConfirmed}
          healthDetails={draft.healthDetails}
          onChange={answer}
          onBack={back}
          onNext={() => {
            if (canLeaveHealth(draft)) void go(next(5));
          }}
          error={error}
        />
      );
    default:
      if (ModelPlan !== undefined && finishing === 'asking' && source !== null) {
        return (
          <ModelPlan
            source={source}
            onDone={() => setFinishing('saved')}
            onCancel={() => {
              setSource(null);
              setFinishing('idle');
            }}
          />
        );
      }
      return (
        <SummaryStep
          draft={draft}
          saving={finishing === 'saving' || finishing === 'asking'}
          onOpenStep={(step) => {
            setFromSummary(true);
            void go(step);
          }}
          onBack={() => void go(5)}
          onFinish={() => void finish()}
          error={
            finishing === 'failed'
              ? ONBOARDING_COPY.planSaveError
              : saveError
                ? ONBOARDING_COPY.saveError
                : null
          }
        />
      );
  }
}
