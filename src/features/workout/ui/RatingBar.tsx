import { cx } from '@shared/libs/cx';
import { RATING_SCALE, ratingWord, type Rating } from '../config/ratingScale';
import scale from './rating.module.css';
import styles from './RatingBar.module.css';

/* features/workout — rates how hard a set was, 1 to 5, with one tap. */

export interface RatingBarProps {
  value: Rating;
  onChange: (rating: Rating) => void;
}

export function RatingBar({ value, onChange }: RatingBarProps) {
  return (
    <div className={scale.scale} data-rating={value}>
      <div className={styles.head}>
        <span>Нагрузка</span>
        <span className={styles.word}>{ratingWord(value)}</span>
      </div>
      <div className={styles.bars} role="group" aria-label="Нагрузка">
        {RATING_SCALE.map((rate) => (
          <button
            key={rate.value}
            type="button"
            className={cx(styles.bar, rate.value <= value && styles.on)}
            aria-pressed={rate.value === value}
            aria-label={`${rate.value}, ${rate.word}`}
            onClick={() => onChange(rate.value)}
          >
            <span style={{ height: 28 + rate.value * 6 }}>{rate.value}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
