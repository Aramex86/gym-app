/* features/workout/model/useWorkoutSession — state and actions of the workout screen (FSAA features model).
   Reads through entities, writes through saveWorkout; no UI. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { readCurrentPlan } from '@entities/plan';
import { listWorkouts, saveWorkout, type StoredWorkout } from '@entities/workout';
import type { Storage } from '@shared/libs/storage';
import { REST_EXTRA_SECONDS } from '../config/rest';
import {
  clearRest,
  correctSet,
  extendRest,
  finishSet,
  moveTo,
  pickWorkout,
  togglePain,
  type SetDraft,
} from './session';
import { useWakeLock } from './useWakeLock';

const CLOCK_MS = 30_000;

/** What the screen renders from. `saved` = the workout is already in storage. */
export type SessionState =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'none' }
  | {
      kind: 'ready';
      workout: StoredWorkout;
      history: StoredWorkout[];
      saved: boolean;
      saveError: boolean;
      now: number;
    };

/** Screen actions. Set actions resolve true when the write went through. */
export interface SessionActions {
  done(index: number, draft: SetDraft): Promise<boolean>;
  correct(setIndex: number, draft: SetDraft): Promise<boolean>;
  pain(index: number): Promise<boolean>;
  extend(): Promise<void>;
  endRest(): Promise<void>;
  go(index: number): Promise<void>;
}

/** Outcome of one action: `written` = a write resolved; `ok` = nothing failed. */
export interface WriteResult<T> {
  workout: T;
  written: boolean;
  saveError: boolean;
  ok: boolean;
}

/**
 * Applies `next` over `prev`, writing it first when `mustSave`.
 * @param keepOnFail true = on a rejected write `next` stays in memory anyway (endRest)
 * Not for actions that must not show unsaved results: leave keepOnFail off.
 */
export async function applyWrite<T>(
  prev: T,
  next: T,
  mustSave: boolean,
  write: (w: T) => Promise<void>,
  keepOnFail = false,
): Promise<WriteResult<T>> {
  if (!mustSave) return { workout: next, written: false, saveError: false, ok: true };
  try {
    await write(next);
    return { workout: next, written: true, saveError: false, ok: true };
  } catch {
    return { workout: keepOnFail ? next : prev, written: false, saveError: true, ok: false };
  }
}

/**
 * Loads today's workout once and exposes the actions. Opening saves nothing; the first `done`
 * or `pain` creates the record. Keeps the screen awake while ready.
 * @param storage optional storage port (tests); default is the app storage
 */
export function useWorkoutSession(storage?: Storage): [SessionState, SessionActions] {
  const [state, setState] = useState<SessionState>({ kind: 'loading' });
  const ref = useRef<SessionState>(state);
  ref.current = state;

  useEffect(() => {
    let alive = true;
    void (async () => {
      let next: SessionState;
      try {
        const [plan, workouts] = await Promise.all([
          readCurrentPlan(storage),
          listWorkouts(storage),
        ]);
        const pick = pickWorkout(plan, workouts, new Date());
        if (pick.kind === 'none') next = { kind: 'none' };
        else if (pick.kind === 'broken') next = { kind: 'error' };
        else {
          next = {
            kind: 'ready',
            workout: pick.workout,
            history: workouts,
            saved: pick.kind === 'continue',
            saveError: false,
            now: Date.now(),
          };
        }
      } catch {
        next = { kind: 'error' };
      }
      if (alive) setState(next);
    })();
    return () => {
      alive = false;
    };
  }, [storage]);

  useEffect(() => {
    const id = setInterval(() => {
      setState((s) => (s.kind === 'ready' ? { ...s, now: Date.now() } : s));
    }, CLOCK_MS);
    return () => clearInterval(id);
  }, []);

  useWakeLock(state.kind === 'ready');

  const run = useCallback(
    async (
      change: (w: StoredWorkout, nowMs: number) => StoredWorkout,
      always: boolean,
      keepOnFail = false,
    ): Promise<boolean> => {
      const cur = ref.current;
      if (cur.kind !== 'ready') return false;
      const nowMs = Date.now();
      const next = change(cur.workout, nowMs);
      const r = await applyWrite(
        cur.workout,
        next,
        always || cur.saved,
        (w) => saveWorkout(w, storage),
        keepOnFail,
      );
      setState((s) =>
        s.kind === 'ready'
          ? {
              ...s,
              workout: r.workout,
              saved: s.saved || r.written,
              saveError: r.saveError,
              now: nowMs,
            }
          : s,
      );
      return r.ok;
    },
    [storage],
  );

  const actions: SessionActions = {
    done: (index, draft) => run((w, t) => finishSet(w, index, draft, t), true),
    correct: (setIndex, draft) => run((w) => correctSet(w, setIndex, draft), false),
    pain: (index) => run((w) => togglePain(w, index), true),
    extend: async () => void (await run((w) => extendRest(w, REST_EXTRA_SECONDS), false)),
    endRest: async () => void (await run((w) => clearRest(w), false, true)),
    go: async (index) => void (await run((w) => moveTo(w, index), false)),
  };
  return [state, actions];
}
