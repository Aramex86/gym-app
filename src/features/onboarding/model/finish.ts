/* features/onboarding/model/finish — "Составить план": turns the draft into the saved profile
   and a generated plan version. Storage is injected so a node test can drive it with a memory driver. */
import type { OnboardingDraft } from '@entities/profile';
import { generatePlan, healthBasis, saveProfileWithPlan } from '@entities/plan';
import type { Storage } from '@shared/libs/storage';
import { buildProfile } from './flow';

/** 'saved' = profile and plan version written (a stored 'not-enough' plan counts, plan 07 assumption 1);
    'blocked' = an answer is missing or a doctor flag is unconfirmed (nothing written);
    'failed' = the write threw. */
export type FinishResult = 'saved' | 'blocked' | 'failed';

/** Saves the finished profile and a new plan version in one transaction. The draft record is kept.
    @param draft the answers; not for a draft that `buildProfile` refuses (returns 'blocked')
    @param storage defaults to the app storage
    @param now the moment of the press; the plan starts on the next training day after it */
export async function finishOnboarding(
  draft: OnboardingDraft,
  storage?: Storage,
  now: Date = new Date(),
): Promise<FinishResult> {
  const profile = buildProfile(draft);
  if (profile === null) return 'blocked';
  try {
    const content = generatePlan(profile, now);
    await saveProfileWithPlan(profile, content, healthBasis(draft), storage, now);
    return 'saved';
  } catch {
    return 'failed';
  }
}
