/* features/onboarding/model/load — async reads the hooks run on mount. Kept apart
   from the hooks so a node test can call them with a memory storage. */
import type { Storage } from '@shared/libs/storage';
import { EMPTY_DRAFT, readOnboardingDraft, readProfile, type OnboardingDraft } from '@entities/profile';
import type { ProfileStatus } from './flow';

/** The stored draft, or EMPTY_DRAFT when none exists. Rejects on a read error:
    WHY: plan 05 step 4 - an empty draft in place of an unreadable one would look like a fresh
    start and overwrite the user's answers on the next save. */
export async function loadDraft(storage?: Storage): Promise<OnboardingDraft> {
  return (await readOnboardingDraft(storage)) ?? EMPTY_DRAFT;
}

/** 'done' with a finished profile, 'none' without, 'error' when the read fails. */
export async function loadProfileStatus(storage?: Storage): Promise<ProfileStatus> {
  try {
    return (await readProfile(storage)) === null ? 'none' : 'done';
  } catch {
    return 'error';
  }
}
