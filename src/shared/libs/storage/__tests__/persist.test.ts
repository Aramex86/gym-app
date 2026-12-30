/* tests for shared/libs/storage/persist — the persistent-storage question. */
import { describe, expect, it } from 'vitest';
import { requestPersistentStorage, type PersistManager } from '../persist';

describe('requestPersistentStorage', () => {
  it('passes the browser answer through', async () => {
    expect(await requestPersistentStorage({ persist: async () => true })).toBe('granted');
    expect(await requestPersistentStorage({ persist: async () => false })).toBe('denied');
  });

  it('returns denied when the browser rejects the question', async () => {
    expect(await requestPersistentStorage({
      persist: async () => { throw new Error('x'); },
    })).toBe('denied');
  });

  it('reports unsupported without a manager and without a persist function', async () => {
    expect(await requestPersistentStorage(null)).toBe('unsupported');
    expect(await requestPersistentStorage({} as PersistManager)).toBe('unsupported');
  });
});
