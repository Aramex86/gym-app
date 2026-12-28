import { CheckMark } from '@shared/ui/atoms/CheckMark';
import { CHANGE_KINDS, type ChangeKind } from '../config/changeKinds';
import styles from './ChangeRow.module.css';

/* features/workout-review — one suggested change. The user keeps it or takes the check off;
   nothing reaches the plan before the main button of the screen. */

export interface ChangeRowProps {
  exercise: string;
  /** For example "40 → 42,5 кг". */
  change: string;
  kind: ChangeKind;
  accepted: boolean;
  onChange: (accepted: boolean) => void;
}

export function ChangeRow({ exercise, change, kind, accepted, onChange }: ChangeRowProps) {
  return (
    <button type="button" className={styles.row} aria-pressed={accepted} onClick={() => onChange(!accepted)}>
      <span>
        <span className={styles.exercise}>{exercise}</span>
        <span className={styles.change} style={accepted ? { color: CHANGE_KINDS[kind] } : undefined}>
          {change}
        </span>
      </span>
      <CheckMark checked={accepted} />
    </button>
  );
}
