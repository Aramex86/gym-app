/* tests for shared/libs/storage/storage — the wrapper over MemoryDriver. */
import { describe, expect, it } from 'vitest';
import { createMemoryDriver } from '../testing/memory-driver';
import { createStorage } from '../storage';

const makeStorage = () => {
  const driver = createMemoryDriver(['profile', 'settings']);
  return { driver, storage: createStorage(driver, ['profile', 'settings']) };
};

describe('createStorage', () => {
  it('put then get returns the value', async () => {
    const { storage } = makeStorage();
    await storage.put('profile', 'current', { schemaVersion: 1, goal: 'mass' });
    await expect(storage.get('profile', 'current')).resolves.toEqual({ schemaVersion: 1, goal: 'mass' });
  });

  it('list returns every entry of one store only', async () => {
    const { storage } = makeStorage();
    await storage.put('profile', 'a', { v: 1 });
    await storage.put('profile', 'b', { v: 2 });
    await storage.put('settings', 'a', { v: 3 });
    await expect(storage.list('profile')).resolves.toEqual([
      { key: 'a', value: { v: 1 } },
      { key: 'b', value: { v: 2 } },
    ]);
    await expect(storage.list('settings')).resolves.toEqual([{ key: 'a', value: { v: 3 } }]);
  });

  it('remove deletes just that key', async () => {
    const { storage } = makeStorage();
    await storage.put('profile', 'a', { v: 1 });
    await storage.put('profile', 'b', { v: 2 });
    await storage.remove('profile', 'a');
    await expect(storage.get('profile', 'a')).resolves.toBeUndefined();
    await expect(storage.get('profile', 'b')).resolves.toEqual({ v: 2 });
  });

  it('deleteAll leaves every store empty', async () => {
    const { storage } = makeStorage();
    await storage.put('profile', 'a', { v: 1 });
    await storage.put('settings', 'b', { v: 2 });
    await storage.deleteAll();
    await expect(storage.list('profile')).resolves.toEqual([]);
    await expect(storage.list('settings')).resolves.toEqual([]);
  });

  it('replaceAll clears and writes in one call', async () => {
    const { storage } = makeStorage();
    await storage.put('profile', 'old', { v: 1 });
    await storage.put('settings', 'keep-source', { v: 1 });
    await storage.replaceAll({
      clear: ['profile', 'settings'],
      puts: [{ store: 'profile', key: 'new', value: { v: 9 } }],
    });
    await expect(storage.list('profile')).resolves.toEqual([{ key: 'new', value: { v: 9 } }]);
    await expect(storage.list('settings')).resolves.toEqual([]);
  });

  it('a failing replaceAll rejects write-failed and the data is unchanged', async () => {
    const { driver, storage } = makeStorage();
    await storage.put('profile', 'current', { v: 1 });
    const before = driver.dump();
    driver.failNextWrite();
    await expect(
      storage.replaceAll({ clear: ['profile'], puts: [{ store: 'profile', key: 'new', value: { v: 9 } }] }),
    ).rejects.toMatchObject({ name: 'StorageError', code: 'write-failed' });
    expect(driver.dump()).toEqual(before);
  });

  it('an unknown store rejects unknown-store without touching the driver', async () => {
    const { driver, storage } = makeStorage();
    await expect(storage.list('nope')).rejects.toMatchObject({ code: 'unknown-store' });
    await expect(storage.put('nope' as never, 'k', {})).rejects.toMatchObject({ code: 'unknown-store', message: expect.stringContaining('nope') });
    await expect(storage.replaceAll({ clear: ['nope'], puts: [] })).rejects.toMatchObject({ code: 'unknown-store' });
    expect(Object.keys(driver.dump())).toEqual(['profile', 'settings']);
  });
});
