/* features/onboarding/model/finish — "Составить план": turns the draft into the saved profile.
   Storage is injected so a node test can drive it with a memory driver. */
import { saveProfile, type OnboardingDraft } from '@entities/profile';
import type { Storage } from '@shared/libs/storage';
import { buildProfile } from './flow';

/** 'saved' = profile written; 'blocked' = an answer is missing or a doctor flag is unconfirmed (nothing written);
    'failed' = the write threw. */
export type FinishResult = 'saved' | 'blocked' | 'failed';

/** Saves the finished profile. The draft record is kept (not deleted).
    @param draft the answers; not for a draft that `buildProfile` refuses (returns 'blocked')
    @param storage defaults to the app storage */
export async function finishOnboarding(draft: OnboardingDraft, storage?: Storage): Promise<FinishResult> {
  const profile = buildProfile(draft);
  if (profile === null) return 'blocked';
  try {
    await saveProfile(profile, storage);
    return 'saved';
  } catch {
    return 'failed';
  }
}
