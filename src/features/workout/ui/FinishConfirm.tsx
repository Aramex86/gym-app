import { useId } from 'react';
import { Button } from '@shared/ui/atoms/Button';
import { WORKOUT_COPY } from '../config/copy';
import styles from './FinishConfirm.module.css';

/* features/workout — confirmation card shown when the user finishes with sets left.
   The parent decides when it is shown; this component has no hidden state. */

export interface FinishConfirmProps {
  onFinish: () => void;
  onContinue: () => void;
}

/** Alert card with "Закончить" / "Продолжить". Not for other confirmations: the text is fixed. */
export function FinishConfirm({ onFinish, onContinue }: FinishConfirmProps) {
  const textId = useId();
  return (
    <div className={styles.card} role="alertdialog" aria-labelledby={textId}>
      <p id={textId} className={`text-body ${styles.text}`}>
        {WORKOUT_COPY.confirm}
      </p>
      <div className={styles.actions}>
        <Button variant="outline" onClick={onFinish}>
          {WORKOUT_COPY.confirmYes}
        </Button>
        <Button variant="main" onClick={onContinue}>
          {WORKOUT_COPY.confirmNo}
        </Button>
      </div>
    </div>
  );
}
