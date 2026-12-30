/* tests for shared/libs/storage/idb — only what node can prove: the
   constructor contract and the failure codes when IndexedDB is absent or
   broken. The real database paths are the browser check in the task. */
import { describe, expect, it, vi } from 'vitest';
import { createIndexedDbDriver } from '../idb';

describe('createIndexedDbDriver', () => {
  it('rejects duplicate store names at construction', () => {
    expect(() => createIndexedDbDriver({ name: 'gym-app', version: 1, stores: ['profile', 'profile'] }))
      .toThrow(RangeError);
  });

  it('rejects an empty store list at construction', () => {
    expect(() => createIndexedDbDriver({ name: 'gym-app', version: 1, stores: [] })).toThrow(RangeError);
  });

  it('reports unsupported when this environment has no IndexedDB', async () => {
    vi.stubGlobal('indexedDB', undefined);
    try {
      const driver = createIndexedDbDriver({ name: 'gym-app', version: 1, stores: ['profile'] });
      await expect(driver.list('profile')).rejects.toMatchObject({
        name: 'StorageError', code: 'unsupported',
      });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('reports open-failed when the factory throws on open', async () => {
    const driver = createIndexedDbDriver(
      { name: 'gym-app', version: 1, stores: ['profile'] },
      { open: () => { throw new Error('boom'); } } as unknown as IDBFactory,
    );
    await expect(driver.list('profile')).rejects.toMatchObject({ name: 'StorageError', code: 'open-failed' });
  });

  it('reports open-failed when the open request errors', async () => {
    const failingRequest = {
      onupgradeneeded: null as unknown,
      onsuccess: null as unknown,
      onerror: null as ((event: Event) => void) | null,
      onblocked: null as unknown,
      error: new Error('db locked'),
    };
    const driver = createIndexedDbDriver(
      { name: 'gym-app', version: 1, stores: ['profile'] },
      { open: () => failingRequest } as unknown as IDBFactory,
    );
    const pending = expect(driver.list('profile')).rejects.toMatchObject({ code: 'open-failed' });
    failingRequest.onerror?.(new Event('error'));
    await pending;
  });
});
