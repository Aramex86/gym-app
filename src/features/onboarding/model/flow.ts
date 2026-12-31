/* features/onboarding/model/flow — pure rules of the onboarding flow (logic in .ts,
   no JSX: the lint plugin allows .tsx only in ui/ and config/). */
import {
  DOCTOR_FLAGS,
  PROFILE_SCHEMA_VERSION,
  doctorBlocks,
  type DoctorFlag,
  type Experience,
  type OnboardingDraft,
  type Profile,
} from '@entities/profile';
import type { Equipment } from '@entities/exercise';
import { clamp } from '../config/scale';
import { HEALTH_DETAILS_MAX } from '../config/health';
import { AGE_RANGE, BODY_MEASURES, BREAK_MONTHS, ONBOARDING_DEFAULTS, TOTAL_STEPS } from '../config/ranges';
import type { WeekDay } from '../config/weekDays';

/** What the main-screen gate knows about the profile on the phone. */
export type ProfileStatus = 'loading' | 'none' | 'error' | 'stale' | 'done';
/** What the gate shows. */
export type GateView = 'wait' | 'redirect' | 'summary' | 'error' | 'show';

/** The step a link asks for: '?step=4' -> 4, '?step=6' -> 6, anything else -> null.
    @param search the query string with its leading '?', or '' */
export function requestedStep(search: string): 4 | 6 | null {
  const value = new URLSearchParams(search).get('step');
  return value === '4' ? 4 : value === '6' ? 6 : null;
}

/** The screen after `step`, never past the last one. */
export function nextStep(step: number): number {
  return Math.min(step + 1, TOTAL_STEPS);
}

/** The screen before `step`, never before the first one. */
export function prevStep(step: number): number {
  return Math.max(step - 1, 1);
}

/** The step "Дальше" saves from `step`. After a summary card was tapped it goes to the first
    still-blocked step, else back to the summary (6). Not for Back: use `prevStep`.
    WHY: review P1 - saving 6 while a step is blocked made the first unblocking tap jump to the summary. */
export function stepAfter(step: number, fromSummary: boolean, draft: OnboardingDraft): number {
  return fromSummary ? (firstBlockedStep(draft) ?? 6) : nextStep(step);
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

/** Values for screen 4: the answers, 60 minutes while unanswered. */
export function daysValues(draft: OnboardingDraft): { days: WeekDay[]; minutes: number; equipment: Equipment[] } {
  return {
    days: draft.days,
    minutes: draft.minutes ?? ONBOARDING_DEFAULTS.minutes,
    equipment: draft.equipment,
  };
}

/** Screen 4 may be left only with at least one day and one piece of equipment. The advice never blocks. */
export function canLeaveDays(draft: OnboardingDraft): boolean {
  return draft.days.length >= 1 && draft.equipment.length >= 1;
}

/** Adds or removes one doctor flag. WHY: plan 06 - any change in the doctor group takes the
    confirmation off, so `doctorConfirmed` is ALWAYS false in the result. */
export function toggleDoctor(
  draft: Pick<OnboardingDraft, 'doctorFlags'>,
  flag: DoctorFlag,
): Pick<OnboardingDraft, 'doctorFlags' | 'doctorConfirmed'> {
  const chosen = new Set(draft.doctorFlags);
  if (chosen.has(flag)) chosen.delete(flag);
  else chosen.add(flag);
  return { doctorFlags: DOCTOR_FLAGS.filter((f) => chosen.has(f)), doctorConfirmed: false };
}

/** Screen 5 may be left unless a doctor flag is chosen and the doctor's answer is not confirmed. */
export function canLeaveHealth(draft: Pick<OnboardingDraft, 'doctorFlags' | 'doctorConfirmed'>): boolean {
  const flags = Object.fromEntries(draft.doctorFlags.map((f) => [f, true]));
  return !doctorBlocks(flags, draft.doctorConfirmed);
}

/** The first screen that still has to be answered before the summary, or null when none.
    Used by the flow to show step 1, 4 or 5 instead of step 6, and by `buildProfile`. */
export function firstBlockedStep(draft: OnboardingDraft): 1 | 4 | 5 | null {
  if (draft.goal === null) return 1;
  if (!canLeaveDays(draft)) return 4;
  if (!canLeaveHealth(draft)) return 5;
  return null;
}

/** The finished profile from a complete draft, or null while `firstBlockedStep` is not null.
    Unanswered body/break/minutes values take the shown defaults. Nutrition flags are not asked: false. */
export function buildProfile(draft: OnboardingDraft): Profile | null {
  if (firstBlockedStep(draft) !== null || draft.goal === null) return null;
  const medical = Object.fromEntries(DOCTOR_FLAGS.map((f) => [f, draft.doctorFlags.includes(f)]));
  return {
    schemaVersion: PROFILE_SCHEMA_VERSION,
    goal: draft.goal,
    ...bodyValues(draft),
    ...breakValues(draft),
    ...daysValues(draft),
    soreAreas: draft.soreAreas,
    medical: { ...(medical as Record<DoctorFlag, boolean>), diabetes: false, kidney: false, stomach: false },
    doctorConfirmed: draft.doctorFlags.length > 0 && draft.doctorConfirmed,
    healthDetails: draft.healthDetails.slice(0, HEALTH_DETAILS_MAX),
  };
}

/** Maps the profile status to what the gate renders. A read error is NOT "no profile". */
export function gateView(status: ProfileStatus): GateView {
  switch (status) {
    case 'loading':
      return 'wait';
    case 'none':
      return 'redirect';
    case 'stale':
      return 'summary';
    case 'error':
      return 'error';
    case 'done':
      return 'show';
  }
}
