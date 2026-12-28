import { Button } from '@shared/ui/atoms/Button';
import { Plate } from '@shared/ui/atoms/Plate';
import { START_WORKOUT } from '../config/copy';
import styles from './WorkoutHero.module.css';

/* features/today — the workout of the day. Without onStart it is a rest day: no main button. */

export interface WorkoutHeroProps {
  title: string;
  details: string;
  onStart?: () => void;
}

export function WorkoutHero({ title, details, onStart }: WorkoutHeroProps) {
  return (
    <section className={styles.hero}>
      <Plate size={290} className={styles.plate} />
      <h2 className={`text-title-lg ${styles.title}`}>{title}</h2>
      <p className={styles.details}>{details}</p>
      {onStart && (
        <Button className={styles.start} onClick={onStart}>
          {START_WORKOUT}
        </Button>
      )}
    </section>
  );
}
