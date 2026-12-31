import { cx } from '@shared/libs/cx';
import styles from './ExerciseProgress.module.css';

/* features/workout — row of exercise segments: done, current (part filled), todo. */

export interface ExerciseProgressProps {
  /** One entry per exercise; `share` is 0..1 and only matters for `current`. */
  segments: readonly { state: 'done' | 'current' | 'todo'; share: number }[];
  /** Accessible text, e.g. "Упражнение 2 из 6". */
  label: string;
}

/** Progress strip over the workout. Not for set-level progress. */
export function ExerciseProgress({ segments, label }: ExerciseProgressProps) {
  return (
    <div className={styles.row} role="img" aria-label={label}>
      {segments.map((s, i) => (
        <div key={i} className={cx(styles.seg, s.state === 'done' && styles.done)}>
          {s.state === 'current' && (
            <div className={styles.fill} style={{ width: Math.min(1, Math.max(0, s.share)) * 100 + '%' }} />
          )}
        </div>
      ))}
    </div>
  );
}
