/* tests for shared/libs/storage/persist — the persistent-storage question. */
import { describe, expect, it } from 'vitest';
import {
  requestPersistentStorage,
  readPersistentStorage,
  type PersistManager,
  type PersistedManager,
} from '../persist';

describe('readPersistentStorage', () => {
  it('maps true to granted and false to not-granted', async () => {
    expect(await readPersistentStorage({ persisted: async () => true })).toBe('granted');
    expect(await readPersistentStorage({ persisted: async () => false })).toBe('not-granted');
  });

  it('a rejected persisted() is not-granted', async () => {
    expect(await readPersistentStorage({
      persisted: async () => { throw new Error('x'); },
    })).toBe('not-granted');
  });

  it('reports unsupported without a manager and without a persisted function', async () => {
    expect(await readPersistentStorage(null)).toBe('unsupported');
    expect(await readPersistentStorage({} as PersistedManager)).toBe('unsupported');
  });
});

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
