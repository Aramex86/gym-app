/* features/plan/model/usePlan — hook of the plan screen (FSAA feature model). */
import { useEffect, useState } from 'react';
import { loadPlanScreen, type PlanScreenState } from './view';

/** 'loading' first, then the result of loadPlanScreen(). Reads once on mount; does not refresh. */
export function usePlan(): PlanScreenState {
  const [state, setState] = useState<PlanScreenState>({ kind: 'loading' });
  useEffect(() => {
    let alive = true;
    void loadPlanScreen().then((result) => {
      if (alive) setState(result);
    });
    return () => {
      alive = false;
    };
  }, []);
  return state;
}
