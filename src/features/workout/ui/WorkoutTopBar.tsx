import { Button } from '@shared/ui/atoms/Button';
import { Icon } from '@shared/ui/atoms/Icon';
import { IconButton } from '@shared/ui/atoms/IconButton';
import { WORKOUT_COPY } from '../config/copy';
import styles from './WorkoutTopBar.module.css';

/* features/workout — top bar of the workout screen: back, day title with elapsed time, "Болит".
   It only reports back and pain events; the parent owns the pain state. */

export interface WorkoutTopBarProps {
  /** Plan day title, e.g. "Грудь и спина". */
  title: string;
  /** Elapsed time text, e.g. "18 минут"; null hides the second line. */
  minutes: string | null;
  /** True when pain is marked for the current exercise. */
  pain: boolean;
  onBack: () => void;
  onPain: () => void;
}

/** Top bar of the workout screen. Not for other screens: the texts are workout-specific. */
export function WorkoutTopBar({ title, minutes, pain, onBack, onPain }: WorkoutTopBarProps) {
  return (
    <div className={styles.bar}>
      <IconButton icon="back" label={WORKOUT_COPY.back} onClick={onBack} />
      <div className={styles.text}>
        <div className={`text-label ${styles.title}`}>{title}</div>
        {minutes !== null && <div className={`text-small ${styles.minutes}`}>{minutes}</div>}
      </div>
      <Button variant={pain ? 'outline' : 'quiet'} aria-pressed={pain} className={styles.pain} onClick={onPain}>
        {pain && <Icon name="check" />}
        {WORKOUT_COPY.pain}
      </Button>
    </div>
  );
}
