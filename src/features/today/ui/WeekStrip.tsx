import { TODAY_COPY } from '../config/copy';
import type { WeekStripDay } from '../model/today';
import { WeekDayCell } from './WeekDayCell';
import styles from './WeekStrip.module.css';

/* features/today/ui/WeekStrip — Monday to Sunday of the current week (FSAA features ui).
   Display only; the days come from model/today weekStrip(). */

/** Seven cells in one row. Pass exactly the 7 days of weekStrip(); not for a month view. */
export function WeekStrip({ days }: { days: readonly WeekStripDay[] }) {
  return (
    <ol className={styles.strip} aria-label={TODAY_COPY.weekLabel}>
      {days.map((day) => (
        <WeekDayCell key={day.key} label={day.label} day={day.day} workout={day.workout} today={day.today} />
      ))}
    </ol>
  );
}
