/* features/workout/__tests__/useWorkoutSession — the write helper of the session hook (FSAA features layer, plan step 13).
   Hooks are not rendered: no DOM test library in the repo. */
import { describe, expect, it } from 'vitest';
import { applyWrite } from '../model/useWorkoutSession';

describe('applyWrite', () => {
  it('resolved write: state is next and written', async () => {
    const r = await applyWrite('prev', 'next', true, async () => undefined);
    expect(r).toEqual({ workout: 'next', written: true, saveError: false, ok: true });
  });

  it('rejected write: state stays prev, saveError set', async () => {
    const r = await applyWrite('prev', 'next', true, () => Promise.reject(new Error('disk')));
    expect(r).toEqual({ workout: 'prev', written: false, saveError: true, ok: false });
  });

  it('rejected write with keepOnFail (endRest): next stays, saveError set', async () => {
    const r = await applyWrite('prev', 'next', true, () => Promise.reject(new Error('disk')), true);
    expect(r.workout).toBe('next');
    expect(r.saveError).toBe(true);
  });

  it('no write needed: memory only, write never called', async () => {
    let calls = 0;
    const r = await applyWrite('prev', 'next', false, async () => {
      calls += 1;
    });
    expect(calls).toBe(0);
    expect(r).toEqual({ workout: 'next', written: false, saveError: false, ok: true });
  });
});
