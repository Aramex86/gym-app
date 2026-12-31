/* features/workout/__tests__/serial — actions run one after the other (FSAA features layer). */
import { describe, expect, it } from 'vitest';
import { createSerial } from '../model/serial';

describe('createSerial', () => {
  it('the second task sees the result of the first, even when the first is slower', async () => {
    const serial = createSerial();
    let state: string[] = [];
    const add = (name: string, ms: number) => async () => {
      const seen = state;
      await new Promise((resolve) => setTimeout(resolve, ms));
      state = [...seen, name];
    };
    await Promise.all([serial(add('set', 15)), serial(add('rest', 0))]);
    expect(state).toEqual(['set', 'rest']);
  });

  it('a rejected task rejects its caller and lets the next one run', async () => {
    const serial = createSerial();
    const failed = serial(() => Promise.reject(new Error('disk')));
    const next = serial(async () => 'ok');
    await expect(failed).rejects.toThrow('disk');
    await expect(next).resolves.toBe('ok');
  });
});
