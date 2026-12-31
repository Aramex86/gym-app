import { cx } from '@shared/libs/cx';
import { formatLoad } from '../model/format';
import styles from './ExerciseRow.module.css';

/* features/plan/ui/ExerciseRow — one exercise line of a day: name left, load right (FSAA feature ui). */

export interface ExerciseRowProps {
  name: string;
  /** null = own body weight. */
  weightKg: number | null;
  sets: number;
  reps: number;
}

/** An `<li>`: use it only inside a `<ul>` (DayCard does). */
export function ExerciseRow({ name, weightKg, sets, reps }: ExerciseRowProps) {
  return (
    <li className={cx('text-body', styles.row)}>
      <span className={styles.name}>{name}</span>
      <span className={styles.load}>{formatLoad(weightKg, sets, reps)}</span>
    </li>
  );
}
