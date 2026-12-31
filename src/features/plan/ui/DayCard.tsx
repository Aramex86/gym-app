import type { PlanDay } from '@entities/plan';
import { cx } from '@shared/libs/cx';
import { Icon } from '@shared/ui/atoms/Icon';
import { WEEKDAY_SHORT } from '../config/copy';
import { exerciseCount } from '../model/format';
import { ExerciseRow } from './ExerciseRow';
import styles from './DayCard.module.css';

/* features/plan/ui/DayCard — one training day of the plan: badge, title, count, chevron;
   expands to the exercise rows (FSAA feature ui). */

export interface DayCardProps {
  day: PlanDay;
  open: boolean;
  onToggle: () => void;
  /** Id of the exercise list, for aria-controls; unique on the screen. */
  id: string;
}

/** A day card. The parent keeps `open` so that only one card is open at a time. */
export function DayCard({ day, open, onToggle, id }: DayCardProps) {
  return (
    <section className={cx(styles.card, open && styles.open)}>
      <button type="button" className={styles.header} aria-expanded={open} aria-controls={id} onClick={onToggle}>
        <span className={cx('text-label', styles.badge)}>{WEEKDAY_SHORT[day.weekDay]}</span>
        <span className={styles.info}>
          <span className={cx('text-heading', styles.title)}>{day.title}</span>
          <span className={cx('text-caption', styles.count)}>{exerciseCount(day.exercises.length)}</span>
        </span>
        <Icon name={open ? 'up' : 'down'} />
      </button>
      {open && (
        <ul id={id} className={styles.list}>
          {day.exercises.map((exercise) => (
            <ExerciseRow
              key={exercise.exerciseId}
              name={exercise.name}
              weightKg={exercise.weightKg}
              sets={exercise.sets}
              reps={exercise.reps}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
