/* features/onboarding/model/load — async reads the hooks run on mount. Kept apart
   from the hooks so a node test can call them with a memory storage. */
import type { Storage } from '@shared/libs/storage';
import { EMPTY_DRAFT, doctorBlocks, readOnboardingDraft, readProfile, type OnboardingDraft } from '@entities/profile';
import { healthBasis, readCurrentPlan, sameHealth } from '@entities/plan';
import { canLeaveHealth, type ProfileStatus } from './flow';

/** The stored draft, or EMPTY_DRAFT when none exists. Rejects on a read error:
    WHY: plan 05 step 4 - an empty draft in place of an unreadable one would look like a fresh
    start and overwrite the user's answers on the next save. */
export async function loadDraft(storage?: Storage): Promise<OnboardingDraft> {
  return (await readOnboardingDraft(storage)) ?? EMPTY_DRAFT;
}

/** 'done' with a finished profile and a current plan, 'none' without a profile, 'stale' when the plan
    is missing or its health answers differ from the draft, 'error' when a read fails.
    WHY: plan 06 step 5 - a profile with a doctor flag and no confirmation is 'none', so even a
    hand-edited store cannot open /plan. */
export async function loadProfileStatus(storage?: Storage): Promise<ProfileStatus> {
  try {
    const profile = await readProfile(storage);
    if (profile === null || doctorBlocks(profile.medical, profile.doctorConfirmed)) return 'none';
    // WHY: review P1 - a draft edited after finishing can hold an unconfirmed doctor flag; /plan stays closed.
    const draft = await readOnboardingDraft(storage);
    if (draft !== null && !canLeaveHealth(draft)) return 'none';
    // WHY: plan 07 assumption 3 - no plan record, or health answers changed since the press, means
    // the plan is stale and the app leads to the summary.
    const plan = await readCurrentPlan(storage);
    if (plan === null) return 'stale';
    if (draft !== null && !sameHealth(plan.basis, healthBasis(draft))) return 'stale';
    return 'done';
  } catch {
    return 'error';
  }
}
