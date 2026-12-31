/* features/onboarding/model/useOnboardingDraft — loads the draft and hands it to the draft
   store, which saves every answer at once through entities/profile. */
import { useEffect, useRef, useState } from 'react';
import { saveOnboardingDraft, type OnboardingDraft } from '@entities/profile';
import { createDraftStore, type DraftStore } from './draftStore';
import { loadDraft } from './load';

export type DraftState =
  | { status: 'loading' }
  | { status: 'load-error' }
  | { status: 'ready'; draft: OnboardingDraft; saveError: boolean };

export interface OnboardingDraftApi extends DraftStore {
  state: DraftState;
}

/** Hook of OnboardingFlow. Answers and moves are in `createDraftStore`; this only loads and re-renders. */
export function useOnboardingDraft(): OnboardingDraftApi {
  const [state, setState] = useState<DraftState>({ status: 'loading' });
  const store = useRef<DraftStore | null>(null);

  useEffect(() => {
    let alive = true;
    loadDraft().then(
      (draft) => {
        if (!alive) return;
        store.current = createDraftStore(draft, (d) => saveOnboardingDraft(d), (view) => {
          if (alive) setState({ status: 'ready', ...view });
        });
        setState({ status: 'ready', draft, saveError: false });
      },
      () => {
        if (alive) setState({ status: 'load-error' });
      },
    );
    return () => {
      alive = false;
    };
  }, []);

  return {
    state,
    answer: (patch) => store.current?.answer(patch),
    go: async (step, patch) => {
      await store.current?.go(step, patch);
    },
  };
}
