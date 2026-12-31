/* features/onboarding/model/flow — pure rules of the onboarding flow (logic in .ts,
   no JSX: the lint plugin allows .tsx only in ui/ and config/). */
import type { Experience, OnboardingDraft } from '@entities/profile';
import { clamp } from '../config/scale';
import { AGE_RANGE, BODY_MEASURES, BREAK_MONTHS, ONBOARDING_DEFAULTS, TOTAL_STEPS } from '../config/ranges';

/** What the main-screen gate knows about the profile on the phone. */
export type ProfileStatus = 'loading' | 'none' | 'error' | 'done';
/** What the gate shows. */
export type GateView = 'wait' | 'redirect' | 'error' | 'show';

/** The screen after `step`, never past the last one. */
export function nextStep(step: number): number {
  return Math.min(step + 1, TOTAL_STEPS);
}

/** The screen before `step`, never before the first one. */
export function prevStep(step: number): number {
  return Math.max(step - 1, 1);
}

/** Values for screen 2: the answers, defaults for the unanswered, all inside their ranges. */
export function bodyValues(draft: OnboardingDraft): { heightCm: number; weightKg: number; age: number } {
  return {
    heightCm: clamp(draft.heightCm ?? ONBOARDING_DEFAULTS.heightCm, BODY_MEASURES.height.min, BODY_MEASURES.height.max),
    weightKg: clamp(draft.weightKg ?? ONBOARDING_DEFAULTS.weightKg, BODY_MEASURES.weight.min, BODY_MEASURES.weight.max),
    age: clamp(draft.age ?? ONBOARDING_DEFAULTS.age, AGE_RANGE.min, AGE_RANGE.max),
  };
}

/** Values for screen 3: the answers, defaults for the unanswered, months inside the range. */
export function breakValues(draft: OnboardingDraft): { breakMonths: number; experience: Experience } {
  return {
    breakMonths: clamp(draft.breakMonths ?? ONBOARDING_DEFAULTS.breakMonths, BREAK_MONTHS.min, BREAK_MONTHS.max),
    experience: draft.experience ?? ONBOARDING_DEFAULTS.experience,
  };
}

/** Screen 1 may be left only with a goal chosen. */
export function canLeaveGoal(draft: OnboardingDraft): boolean {
  return draft.goal !== null;
}

/** Maps the profile status to what the gate renders. A read error is NOT "no profile". */
export function gateView(status: ProfileStatus): GateView {
  switch (status) {
    case 'loading':
      return 'wait';
    case 'none':
      return 'redirect';
    case 'error':
      return 'error';
    case 'done':
      return 'show';
  }
}
