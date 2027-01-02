/* features/install/model/startPersist — FSAA feature model: at app start, ask the
   browser to keep the data once a profile exists and it is not kept yet. */
import { readProfile } from '@entities/profile';
import type { Storage } from '@shared/libs/storage';
import { readPersistentStorage, requestPersistentStorage } from '@shared/libs/storage';

export type StartPersistResult =
  | 'kept-already'
  | 'asked-granted'
  | 'asked-denied'
  | 'no-profile'
  | 'unsupported'
  | 'read-error';

export interface StartPersistDeps {
  readPersisted: () => Promise<'granted' | 'not-granted' | 'unsupported'>;
  askPersist: () => Promise<'granted' | 'denied' | 'unsupported'>;
  storage?: Storage;
}

/** Asks the browser to keep the data when it does not yet and a profile is stored.
    Shows nothing, never throws.
    @param deps overrides for tests; defaults are the shared persist helpers and the app storage.
    Not for the backup reminder — that is a separate flow. */
export async function askPersistOnStart(deps: Partial<StartPersistDeps> = {}): Promise<StartPersistResult> {
  const readPersisted = deps.readPersisted ?? (() => readPersistentStorage());
  const askPersist = deps.askPersist ?? (() => requestPersistentStorage());
  try {
    const kept = await readPersisted();
    if (kept === 'granted') return 'kept-already';
    if (kept === 'unsupported') return 'unsupported';
    let profile;
    try {
      profile = await readProfile(deps.storage);
    } catch {
      return 'read-error';
    }
    if (profile === null) return 'no-profile';
    const answer = await askPersist();
    return answer === 'granted' ? 'asked-granted' : answer === 'denied' ? 'asked-denied' : 'unsupported';
  } catch {
    // WHY: the contract is "never throws"; a rejecting dependency must not break start-up.
    return 'read-error';
  }
}
