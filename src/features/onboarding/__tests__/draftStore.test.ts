/* tests for model/draftStore — overlapping answers and moves (review P1: stale step on the phone). */
import { describe, expect, it } from 'vitest';
import { EMPTY_DRAFT, type OnboardingDraft } from '@entities/profile';
import { createDraftStore, type DraftView } from '../model/draftStore';

/** A fake save: each call waits until the test settles it. */
function fakeSave() {
  const calls: { draft: OnboardingDraft; ok: () => void; fail: () => void }[] = [];
  const save = (draft: OnboardingDraft) =>
    new Promise<OnboardingDraft>((resolve, reject) => {
      const call = {
        draft,
        ok: () => resolve(call.draft),
        fail: () => reject(new Error('disk')),
      };
      calls.push(call);
    });
  return { calls, save };
}
const tick = () => new Promise((r) => setTimeout(r, 0));

function setup() {
  const fake = fakeSave();
  let view: DraftView = { draft: EMPTY_DRAFT, saveError: false };
  const store = createDraftStore(EMPTY_DRAFT, fake.save, (v) => (view = v));
  return { ...fake, store, view: () => view };
}

describe('draftStore', () => {
  it('writes an answer given during a move with the new step', async () => {
    const s = setup();
    const moving = s.store.go(2);
    s.store.answer({ weightKg: 80 });
    await tick();
    s.calls[0].ok();
    await tick();
    s.calls[1].ok();
    await moving;
    await tick();
    expect(s.calls[0].draft.step).toBe(2);
    expect(s.calls[1].draft.step).toBe(2);
    expect(s.calls[1].draft.weightKg).toBe(80);
    expect(s.view().draft.step).toBe(2);
    expect(s.view().draft.weightKg).toBe(80);
  });

  it('keeps the screen on the old step until the move is saved', async () => {
    const s = setup();
    const moving = s.store.go(2);
    expect(s.view().draft.step).toBe(1);
    await tick();
    s.calls[0].ok();
    await moving;
    expect(s.view().draft.step).toBe(2);
  });

  it('does not let a later answer carry the new step when the move failed', async () => {
    const s = setup();
    const moving = s.store.go(2);
    await tick();
    s.calls[0].fail();
    await moving;
    expect(s.view()).toMatchObject({ saveError: true, draft: { step: 1 } });
    s.store.answer({ age: 40 });
    await tick();
    expect(s.calls[1].draft.step).toBe(1);
    expect(s.calls[1].draft.age).toBe(40);
  });

  it('keeps the weight date of the first save', async () => {
    const fake = fakeSave();
    let view: DraftView = { draft: EMPTY_DRAFT, saveError: false };
    const store = createDraftStore(EMPTY_DRAFT, fake.save, (v) => (view = v));
    store.answer({ weightKg: 70 });
    await tick();
    // The real save returns the draft with the date key of the bodyWeight record it made.
    fake.calls[0].draft = { ...fake.calls[0].draft, weightDate: '2026-01-05' };
    fake.calls[0].ok();
    await tick();
    expect(view.draft.weightDate).toBe('2026-01-05');
    store.answer({ weightKg: 71 });
    await tick();
    expect(fake.calls[1].draft.weightDate).toBe('2026-01-05');
  });

  it('keeps the later step when an earlier move fails after a second move', async () => {
    const s = setup();
    const first = s.store.go(3);
    const second = s.store.go(1);
    await tick();
    s.calls[0].fail();
    await tick();
    s.calls[1].ok();
    await Promise.all([first, second]);
    s.store.answer({ age: 30 });
    await tick();
    expect(s.calls[2].draft.step).toBe(1);
  });

  it('next answer carries the shown step when the first move works and the second fails', async () => {
    const s = setup();
    s.store.go(3);
    const second = s.store.go(1);
    await tick();
    s.calls[0].ok();
    await tick();
    s.calls[1].fail();
    await second;
    expect(s.view().draft.step).toBe(3);
    s.store.answer({ age: 30 });
    await tick();
    expect(s.calls[2].draft.step).toBe(s.view().draft.step);
    expect(s.calls[2].draft.step).toBe(3);
  });

  it('next answer carries the shown step after a double tap where the first save fails', async () => {
    const s = setup();
    const first = s.store.go(3);
    const second = s.store.go(3);
    await tick();
    s.calls[0].fail();
    await tick();
    s.calls[1].ok();
    await Promise.all([first, second]);
    expect(s.view().draft.step).toBe(3);
    s.store.answer({ age: 30 });
    await tick();
    expect(s.calls[2].draft.step).toBe(s.view().draft.step);
    expect(s.calls[2].draft.step).toBe(3);
  });
});
