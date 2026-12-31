/* features/workout-review/model/useReview — state and accept action of the review screen (FSAA features model). */
import { useCallback, useEffect, useState } from 'react';
import { acceptReview, loadReview, type ReviewState } from './review';

/**
 * Loads the review once. `accept` resolves true when the write went through, false on a failed save.
 */
export function useReview(): {
  state: ReviewState;
  accept(accepted: ReadonlySet<string>): Promise<boolean>;
} {
  const [state, setState] = useState<ReviewState>({ kind: 'loading' });

  useEffect(() => {
    let alive = true;
    void loadReview().then((next) => {
      if (alive) setState(next);
    });
    return () => {
      alive = false;
    };
  }, []);

  const accept = useCallback(
    async (accepted: ReadonlySet<string>): Promise<boolean> => {
      if (state.kind !== 'ready') return false;
      try {
        await acceptReview({ workout: state.workout, plan: state.plan, rows: state.rows, accepted });
        return true;
      } catch {
        return false;
      }
    },
    [state],
  );

  return { state, accept };
}
