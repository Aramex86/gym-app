/* features/model-plan/model/useModelPlan — FSAA features layer model-plan flow state machine and hook wrapper. */

import { useEffect, useMemo, useState } from 'react';
import {
  buildPlanRequest,
  checkModelPlan,
  planFromModel,
  type ModelPlanSource,
  type PlanContent,
} from '@entities/plan';
import { requestPlan } from '@entities/model-gateway';
import { readSettings, saveAccessCode } from '@entities/settings';
import { listWorkouts } from '@entities/workout';
import type { ErrorKind } from '@shared/config/model-gateway';
import { lastWeights } from './lastWeights';

/** All UI phases of the model-plan flow. */
export type ModelPlanPhase =
  | 'blocked'
  | 'need-code'
  | 'waiting'
  | 'review'
  | 'failed'
  | 'saving'
  | 'save-failed'
  | 'done'
  | 'cancelled';

/** Returned state of the model-plan flow. */
export interface ModelPlanState {
  phase: ModelPlanPhase;
  errorKind?: ErrorKind;
  codeRejected?: boolean;
  preview?: Extract<PlanContent, { status: 'ready' }>;
}

/** External actions from the model-plan flow state machine. */
export interface ModelPlanActions {
  retry(): Promise<void>;
  cancel(): void;
  accept(): Promise<void>;
  decline(): Promise<void>;
  submitCode(code: string): Promise<void>;
}

/** Final shape returned by useModelPlan and by the controller snapshot. */
export type ModelPlanResult = ModelPlanState & ModelPlanActions;

/** Internal dependency ports for tests and deterministic behavior. */
export interface ModelPlanDeps {
  buildPlanRequest: typeof buildPlanRequest;
  readSettings: typeof readSettings;
  saveAccessCode: typeof saveAccessCode;
  requestPlan: typeof requestPlan;
  checkModelPlan: typeof checkModelPlan;
  listWorkouts: typeof listWorkouts;
  lastWeights: typeof lastWeights;
  planFromModel: typeof planFromModel;
  now(): Date;
}

const defaultDeps: ModelPlanDeps = {
  buildPlanRequest,
  readSettings,
  saveAccessCode,
  requestPlan,
  checkModelPlan,
  listWorkouts,
  lastWeights,
  planFromModel,
  now: () => new Date(),
};

/** Controller interface for non-React tests. Do not use directly in UI code. */
export interface ModelPlanController {
  getSnapshot(): ModelPlanState;
  subscribe(listener: (state: ModelPlanState) => void): () => void;
  start(): Promise<void>;
  retry(): Promise<void>;
  cancel(): void;
  accept(): Promise<void>;
  decline(): Promise<void>;
  submitCode(code: string): Promise<void>;
  dispose(): void;
}

class ModelPlanControllerImpl implements ModelPlanController {
  private readonly source: ModelPlanSource;
  private readonly deps: ModelPlanDeps;
  private state: ModelPlanState = { phase: 'blocked' };
  private listeners = new Set<(state: ModelPlanState) => void>();
  private request: NonNullable<ReturnType<typeof buildPlanRequest>> | null = null;
  private accessCode: string | null = null;
  private requestToken = 0;
  private controller: AbortController | null = null;
  private retryDeclineFallback = false;

  constructor(source: ModelPlanSource, deps: ModelPlanDeps) {
    this.source = source;
    this.deps = deps;
  }

  getSnapshot(): ModelPlanState {
    return this.state;
  }

  subscribe(listener: (state: ModelPlanState) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(next: ModelPlanState): void {
    this.state = next;
    for (const listener of this.listeners) listener(next);
  }

  private setFailed(kind: ErrorKind): void {
    this.emit({ phase: 'failed', errorKind: kind, preview: this.state.preview });
  }

  private requestIsCurrent(token: number): boolean {
    return token === this.requestToken;
  }

  private stopActiveRequest(): void {
    if (this.controller === null) return;
    this.controller.abort();
    this.controller = null;
  }

  private async sendCurrentRequest(): Promise<void> {
    if (this.request === null) {
      this.emit({ phase: 'blocked' });
      return;
    }
    if (this.accessCode === null || this.accessCode.trim() === '') {
      this.accessCode = null;
      this.emit({ phase: 'need-code', codeRejected: false });
      return;
    }

    this.stopActiveRequest();
    this.controller = new AbortController();
    const token = this.requestToken + 1;
    this.requestToken = token;
    this.retryDeclineFallback = false;
    this.emit({ phase: 'waiting' });

    const result = await this.deps.requestPlan(this.request, this.accessCode, undefined, this.controller.signal);
    if (!this.requestIsCurrent(token)) return;

    if (!result.ok) {
      if (result.kind === 'wrong_code') {
        try {
          await this.deps.saveAccessCode('');
        } catch {
          this.setFailed('server');
          return;
        }
        if (!this.requestIsCurrent(token)) return;
        this.accessCode = null;
        this.emit({ phase: 'need-code', codeRejected: true });
        return;
      }
      this.setFailed(result.kind);
      return;
    }

    const checked = this.deps.checkModelPlan(result.value, this.request);
    if (!checked.ok) {
      this.setFailed('invalid_answer');
      return;
    }

    try {
      const workouts = await this.deps.listWorkouts();
      if (!this.requestIsCurrent(token)) return;
      const preview = this.deps.planFromModel(
        result.value,
        this.source.profile,
        this.deps.lastWeights(workouts),
        this.deps.now(),
      );
      this.emit({ phase: 'review', preview });
    } catch {
      this.setFailed('server');
    }
  }

  async start(): Promise<void> {
    this.request = this.deps.buildPlanRequest(this.source.profile);
    if (this.request === null) {
      this.emit({ phase: 'blocked' });
      return;
    }
    try {
      const settings = await this.deps.readSettings();
      this.accessCode = settings.accessCode;
      this.retryDeclineFallback = false;
    } catch {
      this.setFailed('server');
      return;
    }
    await this.sendCurrentRequest();
  }

  async retry(): Promise<void> {
    if (this.state.phase === 'save-failed') {
      await this.accept();
      return;
    }
    if (this.retryDeclineFallback) {
      await this.decline();
      return;
    }
    if (this.state.phase === 'need-code') return;
    if (this.state.phase === 'blocked') return;
    await this.sendCurrentRequest();
  }

  cancel(): void {
    if (this.state.phase !== 'waiting') return;
    // WHY: cancelling bumps requestToken so a late async response cannot overwrite "cancelled".
    this.requestToken += 1;
    this.stopActiveRequest();
    this.emit({ phase: 'cancelled', preview: this.state.preview });
  }

  async accept(): Promise<void> {
    if (this.state.phase !== 'review' || this.state.preview === undefined) return;
    this.emit({ phase: 'saving', preview: this.state.preview });
    try {
      await this.source.save(this.state.preview);
      this.emit({ phase: 'done' });
    } catch {
      this.emit({ phase: 'save-failed', preview: this.state.preview });
    }
  }

  async decline(): Promise<void> {
    if (this.source.hasCurrentPlan) {
      this.retryDeclineFallback = false;
      this.emit({ phase: 'done' });
      return;
    }

    if (this.source.fallback === undefined) {
      this.retryDeclineFallback = true;
      this.setFailed('server');
      return;
    }

    try {
      const saved = await this.source.fallback();
      if (!saved) {
        this.retryDeclineFallback = true;
        this.setFailed('server');
        return;
      }
    } catch {
      this.retryDeclineFallback = true;
      this.setFailed('server');
      return;
    }

    this.retryDeclineFallback = false;
    this.emit({ phase: 'done' });
  }

  async submitCode(code: string): Promise<void> {
    try {
      await this.deps.saveAccessCode(code);
    } catch {
      this.setFailed('server');
      return;
    }
    const trimmed = code.trim();
    this.accessCode = trimmed === '' ? null : trimmed;
    await this.sendCurrentRequest();
  }

  dispose(): void {
    this.requestToken += 1;
    this.stopActiveRequest();
    this.listeners.clear();
  }
}

/** Creates a non-React controller around the model-plan flow state machine. */
export function createModelPlanController(source: ModelPlanSource, deps?: Partial<ModelPlanDeps>): ModelPlanController {
  return new ModelPlanControllerImpl(source, { ...defaultDeps, ...deps });
}

/** Hook wrapper over the model-plan state machine. */
export function useModelPlan(source: ModelPlanSource, deps?: Partial<ModelPlanDeps>): ModelPlanResult {
  const controller = useMemo(() => createModelPlanController(source, deps), [source, deps]);
  const [state, setState] = useState<ModelPlanState>(controller.getSnapshot());

  useEffect(() => {
    const unsubscribe = controller.subscribe(setState);
    void controller.start();
    return () => {
      unsubscribe();
      controller.dispose();
    };
  }, [controller]);

  return {
    ...state,
    retry: () => controller.retry(),
    cancel: () => controller.cancel(),
    accept: () => controller.accept(),
    decline: () => controller.decline(),
    submitCode: (code) => controller.submitCode(code),
  };
}
