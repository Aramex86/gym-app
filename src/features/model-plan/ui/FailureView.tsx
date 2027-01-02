/* features/model-plan/ui/FailureView — FSAA features layer UI for model request failures.
   Shows a failure message with retry and keep actions. */

import type { ErrorKind } from '@shared/config/model-gateway';
import { MODEL_PLAN_COPY, modelPlanFailureMessage } from '../config/copy';
import { Button } from '@shared/ui/atoms/Button';
import styles from './ModelPlanFlow.module.css';

export interface FailureViewProps {
  /** Gateway/model failure kind. */
  kind: Exclude<ErrorKind, 'wrong_code'>;
  /** Whether the profile already has a current plan. */
  hasCurrentPlan: boolean;
  /** Label for keeping the current/template plan. */
  keepLabel: string;
  /** Called when retry is requested. */
  onRetry(): void;
  /** Called when user keeps current/template plan. */
  onKeep(): void;
}

/** Failed state content with message and retry/keep actions. */
export function FailureView({ kind, hasCurrentPlan, keepLabel, onRetry, onKeep }: FailureViewProps) {
  return (
    <section className={styles.screen}>
      <p className={`text-body ${styles.text}`}>{modelPlanFailureMessage(kind, hasCurrentPlan)}</p>
      <div className={styles.actions}>
        <Button variant="quiet" onClick={onKeep}>
          {keepLabel}
        </Button>
        <Button variant="model" onClick={onRetry}>
          {MODEL_PLAN_COPY.retry}
        </Button>
      </div>
    </section>
  );
}
