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
