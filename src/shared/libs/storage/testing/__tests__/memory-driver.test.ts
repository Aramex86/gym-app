/* tests for shared/libs/storage/testing/memory-driver — the in-memory driver
   every storage test above the driver runs on (vitest node environment). */
import { describe, expect, it } from 'vitest';
import { createMemoryDriver } from '../memory-driver';
import { StorageError } from '../../port';

describe('createMemoryDriver', () => {
  it('runs a put → get → list → remove round trip', async () => {
    const driver = createMemoryDriver(['profile']);
    await driver.put('profile', 'current', { schemaVersion: 1, goal: 'mass' });
    await expect(driver.get('profile', 'current')).resolves.toEqual({ schemaVersion: 1, goal: 'mass' });
    await expect(driver.list('profile')).resolves.toEqual([{ key: 'current', value: { schemaVersion: 1, goal: 'mass' } }]);
    await driver.remove('profile', 'current');
    await expect(driver.get('profile', 'current')).resolves.toBeUndefined();
    await expect(driver.list('profile')).resolves.toEqual([]);
  });

  it('keeps stored data unchanged when the caller mutates its own copy', async () => {
    const driver = createMemoryDriver(['profile']);
    const value = { schemaVersion: 1, tags: ['a'] };
    await driver.put('profile', 'current', value);
    value.tags.push('b');
    const stored = await driver.get('profile', 'current') as { tags: string[] };
    (stored as { goal?: string }).goal = 'mutated';
    expect(stored.tags).toEqual(['a']);
    await expect(driver.get('profile', 'current')).resolves.not.toHaveProperty('goal');
  });

  it('rejects a store it was not created with', async () => {
    const driver = createMemoryDriver(['profile']);
    await expect(driver.list('settings')).rejects.toMatchObject({
      name: 'StorageError', code: 'unknown-store',
    });
    await expect(driver.put('settings', 'current', {})).rejects.toMatchObject({ code: 'unknown-store' });
  });

  it('failNextWrite makes one put reject and leaves the dump unchanged', async () => {
    const driver = createMemoryDriver(['profile']);
    await driver.put('profile', 'current', { schemaVersion: 1 });
    const before = driver.dump();
    driver.failNextWrite();
    await expect(driver.put('profile', 'other', { schemaVersion: 9 })).rejects.toMatchObject({ code: 'write-failed' });
    expect(driver.dump()).toEqual(before);
    // the flag cleared itself: the next call succeeds
    await expect(driver.put('profile', 'other', { schemaVersion: 9 })).resolves.toBeUndefined();
    expect(driver.dump().profile.other).toEqual({ schemaVersion: 9 });
  });

  it('failNextWrite makes replaceAll reject and leaves the dump unchanged', async () => {
    const driver = createMemoryDriver(['profile']);
    await driver.put('profile', 'current', { schemaVersion: 1 });
    const before = driver.dump();
    driver.failNextWrite();
    await expect(
      driver.replaceAll({ clear: ['profile'], puts: [{ store: 'profile', key: 'new', value: {} }] }),
    ).rejects.toMatchObject({ code: 'write-failed' });
    expect(driver.dump()).toEqual(before);
  });

  it('dump returns a copy, not the live state', async () => {
    const driver = createMemoryDriver(['profile']);
    await driver.put('profile', 'current', { schemaVersion: 1 });
    const dump = driver.dump();
    (dump.profile.current as { schemaVersion: number }).schemaVersion = 99;
    expect(driver.dump().profile.current).toEqual({ schemaVersion: 1 });
  });

  it('replaceAll writes everything in one swap', async () => {
    const driver = createMemoryDriver(['profile', 'settings']);
    await driver.put('profile', 'old', { schemaVersion: 1 });
    await driver.replaceAll({
      clear: ['profile'],
      puts: [{ store: 'profile', key: 'new', value: { schemaVersion: 1, goal: 'mass' } }],
    });
    expect(driver.dump()).toEqual({ profile: { new: { schemaVersion: 1, goal: 'mass' } }, settings: {} });
  });
});
