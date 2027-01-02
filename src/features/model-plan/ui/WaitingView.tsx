/* features/model-plan/ui/WaitingView — FSAA features layer UI for the model waiting state.
   Shows progress and the single exit action while the request is in flight. */

import { MODEL_PLAN_COPY } from '../config/copy';
import { Button } from '@shared/ui/atoms/Button';
import { Plate } from '@shared/ui/atoms/Plate';
import styles from './ModelPlanFlow.module.css';

export interface WaitingViewProps {
  /**
   * Called when the waiting request should be cancelled.
   * Do not use this component for non-cancellable background operations.
   */
  onCancel(): void;
}

/** Waiting screen with spinner-like plate and one cancel button. */
export function WaitingView({ onCancel }: WaitingViewProps) {
  return (
    <section className={styles.screen}>
      <Plate size={160} busy />
      <p className={`text-body ${styles.text}`}>{MODEL_PLAN_COPY.waiting}</p>
      <Button variant="quiet" onClick={onCancel}>
        {MODEL_PLAN_COPY.cancel}
      </Button>
    </section>
  );
}
