import { IconButton } from '@shared/ui/atoms/IconButton';
import styles from './StepHeader.module.css';

/* features/onboarding — place in the onboarding: back, progress line, "3 из 6". */

export interface StepHeaderProps {
  step: number;
  total: number;
  /** Not given on the first step: there is nowhere to go back to. */
  onBack?: () => void;
}

export function StepHeader({ step, total, onBack }: StepHeaderProps) {
  return (
    <div className={styles.header}>
      {onBack && <IconButton icon="back" label="Назад" onClick={onBack} />}
      <div className={styles.track} aria-hidden="true">
        <div className={styles.done} style={{ width: `${(step / total) * 100}%` }} />
      </div>
      <span>
        {step} из {total}
      </span>
    </div>
  );
}
