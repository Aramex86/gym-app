/* features/model-plan/ui/ModelPlanFlow — FSAA features layer orchestrator of model-plan UI phases.
   Connects useModelPlan state machine to phase-specific presentational views. */

import { useEffect, type ReactNode } from 'react';
import type { ModelPlanSource, PlanContent } from '@entities/plan';
import { MODEL_PLAN_COPY } from '../config/copy';
import { useModelPlan, type ModelPlanResult } from '../model/useModelPlan';
import { Button } from '@shared/ui/atoms/Button';
import { CodeDialog } from '@shared/ui/molecules/CodeDialog';
import { FailureView } from './FailureView';
import { ReviewView } from './ReviewView';
import { WaitingView } from './WaitingView';
import styles from './ModelPlanFlow.module.css';

/** Ready plan content used by the preview callback in ModelPlanFlow. */
export type ReadyContent = Extract<PlanContent, { status: 'ready' }>;

export interface ModelPlanFlowProps {
  /** Input source with profile and save/fallback ports for the model-plan flow. */
  source: ModelPlanSource;
  /**
   * Caller-owned preview renderer.
   * Use this to keep ModelPlanFlow independent from feature-level preview implementations.
   */
  preview: (content: ReadyContent) => ReactNode;
  /** Called when flow is finished (accepted or kept). */
  onDone(): void;
  /** Called when flow is cancelled or leaves this screen. */
  onCancel(): void;
}

type TerminalPhase = Extract<ModelPlanResult['phase'], 'done' | 'cancelled'>;

function TerminalPhaseEffect({
  phase,
  onDone,
  onCancel,
}: {
  phase: TerminalPhase;
  onDone(): void;
  onCancel(): void;
}) {
  useEffect(() => {
    if (phase === 'done') {
      onDone();
      return;
    }
    onCancel();
  }, [phase, onDone, onCancel]);

  return null;
}

/** Phase router for the model-plan flow: code, waiting, review, failed, blocked and terminal callbacks. */
export function ModelPlanFlow({ source, preview, onDone, onCancel }: ModelPlanFlowProps) {
  const modelPlan = useModelPlan(source);
  const keepLabel = source.hasCurrentPlan ? MODEL_PLAN_COPY.keepCurrent : MODEL_PLAN_COPY.takeTemplate;

  if (modelPlan.phase === 'done' || modelPlan.phase === 'cancelled') {
    return <TerminalPhaseEffect phase={modelPlan.phase} onDone={onDone} onCancel={onCancel} />;
  }

  if (modelPlan.phase === 'need-code') {
    return (
      <CodeDialog
        title={MODEL_PLAN_COPY.codeTitle}
        text={MODEL_PLAN_COPY.codeText}
        error={modelPlan.codeRejected ? MODEL_PLAN_COPY.codeWrong : undefined}
        submitLabel={MODEL_PLAN_COPY.codeSubmit}
        cancelLabel={MODEL_PLAN_COPY.cancel}
        onSubmit={(code) => void modelPlan.submitCode(code)}
        onCancel={onCancel}
      />
    );
  }

  if (modelPlan.phase === 'waiting') {
    return (
      <WaitingView
        onCancel={() => {
          modelPlan.cancel();
          // WHY: Step 9 requires waiting cancel as the only tappable exit from the flow screen.
          onCancel();
        }}
      />
    );
  }

  if (modelPlan.phase === 'review' || modelPlan.phase === 'saving' || modelPlan.phase === 'save-failed') {
    if (modelPlan.preview === undefined) return null;
    return (
      <ReviewView
        content={modelPlan.preview}
        preview={preview}
        onAccept={() => void modelPlan.accept()}
        onKeep={() => void modelPlan.decline()}
        keepLabel={keepLabel}
        saving={modelPlan.phase === 'saving'}
        saveFailed={modelPlan.phase === 'save-failed'}
      />
    );
  }

  if (modelPlan.phase === 'failed') {
    const kind = modelPlan.errorKind === undefined || modelPlan.errorKind === 'wrong_code' ? 'server' : modelPlan.errorKind;
    return (
      <FailureView
        kind={kind}
        hasCurrentPlan={source.hasCurrentPlan}
        keepLabel={keepLabel}
        onRetry={() => void modelPlan.retry()}
        onKeep={() => void modelPlan.decline()}
      />
    );
  }

  return (
    <section className={styles.screen}>
      <p className={`text-body ${styles.text}`}>{MODEL_PLAN_COPY.blocked}</p>
      <Button variant="quiet" onClick={onCancel}>
        Назад
      </Button>
    </section>
  );
}
