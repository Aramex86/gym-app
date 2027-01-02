/* shared/libs/storage — asks the browser to keep this site's data (the
   persistent-storage permission). Returns the browser's answer, never a
   guess; task 10 calls it at start-up, task 16 shows the backup reminder. */

export type PersistAnswer = 'granted' | 'denied' | 'unsupported';

export interface PersistManager {
  persist(): Promise<boolean>;
}

/** Asks the browser to keep this site's data. Returns the browser's answer,
    never a guess, and never throws. */
export async function requestPersistentStorage(
  manager: PersistManager | null = globalThis.navigator?.storage ?? null,
): Promise<PersistAnswer> {
  if (!manager || typeof manager.persist !== 'function') return 'unsupported';
  try {
    return (await manager.persist()) ? 'granted' : 'denied';
  } catch {
    // WHY: a rejected persist() means the browser did not promise to keep the
    // data — the honest answer is "denied", never "granted", never a throw.
    return 'denied';
  }
}

export type PersistedAnswer = 'granted' | 'not-granted' | 'unsupported';

export interface PersistedManager {
  persisted(): Promise<boolean>;
}

/** Asks whether the browser already keeps this site's data. Never asks for it,
    never throws.
    @param manager storage manager to query; defaults to navigator.storage.
    Not for requesting persistence — use requestPersistentStorage for that. */
export async function readPersistentStorage(
  manager: PersistedManager | null = globalThis.navigator?.storage ?? null,
): Promise<PersistedAnswer> {
  if (!manager || typeof manager.persisted !== 'function') return 'unsupported';
  try {
    return (await manager.persisted()) ? 'granted' : 'not-granted';
  } catch {
    // WHY: plan step 6 - a rejected persisted() is never "granted".
    return 'not-granted';
  }
}
