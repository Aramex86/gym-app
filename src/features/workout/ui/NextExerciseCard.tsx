import { Icon } from '@shared/ui/atoms/Icon';
import { WORKOUT_COPY } from '../config/copy';
import styles from './NextExerciseCard.module.css';

/* features/workout — "next exercise" card; a tap skips ahead.
   The parent hides it when there is no target; this component has no hidden state. */

export interface NextExerciseCardProps {
  /** Next exercise name. */
  name: string;
  /** True = the one main action of the screen (white card, exercise has no sets left). */
  main: boolean;
  onOpen: () => void;
}

/** Card with caption, next exercise name and a chevron. Not for lists of exercises. */
export function NextExerciseCard({ name, main, onOpen }: NextExerciseCardProps) {
  return (
    <button type="button" className={`${styles.card} ${main ? styles.main : styles.dark}`} onClick={onOpen}>
      <span className={styles.text}>
        <span className={`text-small ${styles.caption}`}>{WORKOUT_COPY.next}</span>
        <span className={`text-heading ${styles.name}`}>{name}</span>
      </span>
      <span className={styles.icon}>
        <Icon name="forward" />
      </span>
    </button>
  );
}
