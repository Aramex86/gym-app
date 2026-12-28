import { WEEK_DAYS, type WeekDay } from '../config/weekDays';
import styles from './DayPicker.module.css';

/* features/onboarding — training days of the week. Returns the days in week order. */

export interface DayPickerProps {
  value: readonly WeekDay[];
  onChange: (days: WeekDay[]) => void;
}

export function DayPicker({ value, onChange }: DayPickerProps) {
  const toggle = (day: WeekDay) =>
    onChange(WEEK_DAYS.map((d) => d.value).filter((d) => (d === day ? !value.includes(d) : value.includes(d))));

  return (
    <div className={styles.week} role="group" aria-label="Дни тренировок">
      {WEEK_DAYS.map((day) => (
        <button
          key={day.value}
          type="button"
          className={styles.day}
          aria-label={day.full}
          aria-pressed={value.includes(day.value)}
          onClick={() => toggle(day.value)}
        >
          {day.short}
        </button>
      ))}
    </div>
  );
}
