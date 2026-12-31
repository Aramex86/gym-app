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

  /* A hand-rolled fake database: the request succeeds, but the readwrite
     transaction aborts (or commits) afterwards — the exact gap P1 found, and
     invisible to the in-memory driver, which commits synchronously. */
  const makeFakeDatabaseAfterOpen = () => {
    const putRequest = { onsuccess: null as unknown, onerror: null as unknown };
    const putCalls: unknown[] = [];
    const transaction = {
      // WHY: review P1 - real IndexedDB throws DataError when a store with an
      // in-line keyPath gets a second (key) argument to put().
      objectStore: () => ({
        put: (...args: unknown[]) => {
          if (args.length > 1) throw new Error('DataError: key passed to a store with an in-line keyPath');
          putCalls.push(args[0]);
          return putRequest;
        },
        clear: () => putRequest,
      }),
      oncomplete: null as unknown,
      onabort: null as unknown,
      onerror: null as unknown,
      error: new Error('quota exceeded'),
    };
    const database = {
      objectStoreNames: { contains: () => true },
      transaction: () => transaction,
    };
    const openRequest = {
      onupgradeneeded: null as unknown,
      onsuccess: null as unknown,
      onerror: null as unknown,
      onblocked: null as unknown,
      error: null,
      result: database,
    };
    const driver = createIndexedDbDriver(
      { name: 'gym-app', version: 1, stores: ['profile'] },
      { open: () => openRequest } as unknown as IDBFactory,
    );
    const fire = (handler: unknown) => (handler as (event: Event) => void)(new Event('success'));
    const settleOpen = () => {
      fire(openRequest.onsuccess);
      // Let the driver create its transaction and install the request handlers.
      return new Promise((resolve) => setTimeout(resolve, 0));
    };
    return { driver, transaction, putRequest, putCalls, fire, settleOpen };
  };

  it('puts the {key, value} row without a second key argument', async () => {
    const { driver, transaction, putCalls, fire, settleOpen } = makeFakeDatabaseAfterOpen();
    const pending = driver.put('profile', 'current', { schemaVersion: 1 });
    await settleOpen();
    fire(transaction.oncomplete);
    await pending;
    expect(putCalls).toEqual([{ key: 'current', value: { schemaVersion: 1 } }]);
  });

  it('replaceAll puts rows without a second key argument', async () => {
    const { driver, transaction, putCalls, fire, settleOpen } = makeFakeDatabaseAfterOpen();
    const pending = driver.replaceAll({
      clear: ['profile'],
      puts: [{ store: 'profile', key: 'current', value: { schemaVersion: 1 } }],
    });
    await settleOpen();
    fire(transaction.oncomplete);
    await pending;
    expect(putCalls).toEqual([{ key: 'current', value: { schemaVersion: 1 } }]);
  });

  it('rejects with write-failed when the transaction aborts after the request succeeded', async () => {
    const { driver, transaction, putRequest, fire, settleOpen } = makeFakeDatabaseAfterOpen();
    const pending = expect(driver.put('profile', 'current', { schemaVersion: 1 })).rejects.toMatchObject({
      name: 'StorageError', code: 'write-failed',
    });
    await settleOpen();
    fire(putRequest.onsuccess);
    fire(transaction.onabort);
    await pending;
  });

  it('resolves a put only when the readwrite transaction commits, not on the request', async () => {
    const { driver, transaction, putRequest, fire, settleOpen } = makeFakeDatabaseAfterOpen();
    const pending = driver.put('profile', 'current', { schemaVersion: 1 });
    let outcome: 'resolved' | 'rejected' | 'pending' = 'pending';
    pending.then(
      () => { outcome = 'resolved'; },
      () => { outcome = 'rejected'; },
    );
    await settleOpen();
    fire(putRequest.onsuccess);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(outcome, 'a request success alone is not a save').toBe('pending');
    fire(transaction.oncomplete);
    await pending;
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(outcome).toBe('resolved');
  });
});
