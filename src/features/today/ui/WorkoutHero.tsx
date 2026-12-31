import { Button } from '@shared/ui/atoms/Button';
import { Plate } from '@shared/ui/atoms/Plate';
import styles from './WorkoutHero.module.css';

/* features/today/ui/WorkoutHero — the Today card (FSAA features ui). Without an action there is no
   main button (rest day, finished). The button label comes from the caller. */

export interface WorkoutHeroProps {
  title: string;
  details: string;
  /** null/absent = no main button (rest day, finished). */
  action?: { label: string; onPress: () => void } | null;
}

/** The card with title, one line and at most one main button. Not for lists of workouts. */
export function WorkoutHero({ title, details, action }: WorkoutHeroProps) {
  return (
    <section className={styles.hero}>
      <Plate size={290} className={styles.plate} />
      <h2 className={`text-title-lg ${styles.title}`}>{title}</h2>
      <p className={styles.details}>{details}</p>
      {action && (
        <Button variant="main" className={styles.start} onClick={action.onPress}>
          {action.label}
        </Button>
      )}
    </section>
  );
}
