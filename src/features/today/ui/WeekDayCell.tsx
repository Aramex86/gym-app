import { cx } from '@shared/libs/cx';
import styles from './WeekDayCell.module.css';

/* features/today/ui/WeekDayCell — one day of the week strip (FSAA features ui). Display only:
   not pressable, no tab stop. It lives in features because it knows training days. */

export interface WeekDayCellProps {
  /** Short week day name, "Пн". */
  label: string;
  /** Day of the month. */
  day: number;
  /** A plan training date: shows the dot. */
  workout: boolean;
  /** The current day: filled cell. */
  today: boolean;
}

/** One cell of the week strip. Render inside a list; do not use for a pressable day. */
export function WeekDayCell({ label, day, workout, today }: WeekDayCellProps) {
  return (
    <li
      className={cx(styles.cell, workout && styles.workout, today && styles.today)}
      aria-current={today ? 'date' : undefined}
    >
      <span className={cx('text-caption', styles.name)}>{label}</span>
      <span className={cx('text-heading', styles.number)}>{day}</span>
      {workout && <span className={styles.dot} aria-hidden="true" />}
    </li>
  );
}
