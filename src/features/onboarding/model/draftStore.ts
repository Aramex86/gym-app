/* features/onboarding/model/draftStore — the save queue and the shown draft of the onboarding,
   with no React in it so a node test can drive it with a fake save. */
import type { OnboardingDraft } from '@entities/profile';

/** What the screen shows. */
export interface DraftView {
  draft: OnboardingDraft;
  saveError: boolean;
}

export interface DraftStore {
  /** Shows the answer at once, then saves it. A failed save sets `saveError`; the value stays. */
  answer: (patch: Partial<OnboardingDraft>) => void;
  /** Saves `patch` plus the new `step` and moves the screen only after the save worked.
      A failed save keeps the screen and sets `saveError`. */
  go: (step: number, patch?: Partial<OnboardingDraft>) => Promise<void>;
}

/** Creates the store for one loaded draft. `save` writes the whole draft and returns it with
    `weightDate` filled; `onView` gets every new view. Saves run one after another and each
    writes the draft built when it RUNS, so the last change wins. `base` is what the phone
    should hold (it already has the step of a pending `go`); the view is what the screen shows.
    Not for use before the draft is loaded. */
export function createDraftStore(
  initial: OnboardingDraft,
  save: (draft: OnboardingDraft) => Promise<OnboardingDraft>,
  onView: (view: DraftView) => void,
): DraftStore {
  let base = initial;
  let view: DraftView = { draft: initial, saveError: false };
  let queue: Promise<unknown> = Promise.resolve();
  let moveSeq = 0;

  const show = (patch: Partial<OnboardingDraft>, saveError: boolean) => {
    view = { draft: { ...view.draft, ...patch }, saveError };
    onView(view);
  };

  /** Runs one save after the earlier ones; true when it worked. `step` pins the step of a `go`. */
  const enqueue = (step?: number): Promise<boolean> => {
    const run = queue.then(async () => {
      try {
        const saved = await save(step === undefined ? base : { ...base, step });
        // Keep the date key of the bodyWeight record that the first save made.
        base = { ...base, weightDate: base.weightDate ?? saved.weightDate };
        view = { ...view, draft: { ...view.draft, weightDate: view.draft.weightDate ?? saved.weightDate } };
        onView(view);
        return true;
      } catch {
        return false;
      }
    });
    queue = run;
    return run;
  };

  const answer = (patch: Partial<OnboardingDraft>) => {
    base = { ...base, ...patch };
    show(patch, false);
    void enqueue().then((ok) => {
      if (!ok) show({}, true);
    });
  };

  const go = async (step: number, patch: Partial<OnboardingDraft> = {}) => {
    const seq = ++moveSeq;
    // WHY: the new step goes into `base` now, so an answer given while this save is
    // pending is written with the new step; the screen still moves only after success.
    base = { ...base, ...patch, step };
    show(patch, false);
    if (await enqueue(step)) {
      show({ step }, false);
    } else {
      // WHY: review P1 - only the newest move owns `base.step`; it falls back to the step
      // shown NOW (an earlier move may have succeeded meanwhile). Older failed moves leave it.
      if (seq === moveSeq) base = { ...base, step: view.draft.step };
      show({}, true);
    }
  };

  return { answer, go };
}
