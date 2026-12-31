/* features/today/model/useToday — hook of the Today screen (FSAA features model). */
import { useEffect, useState } from 'react';
import { loadToday, type TodayState } from './load';

/** 'loading' first, then the result of loadToday() with the phone clock. Reads once on mount;
    does not refresh at midnight. */
export function useToday(): TodayState {
  const [state, setState] = useState<TodayState>({ kind: 'loading' });
  useEffect(() => {
    let alive = true;
    void loadToday(undefined, new Date()).then((result) => {
      if (alive) setState(result);
    });
    return () => {
      alive = false;
    };
  }, []);
  return state;
}
