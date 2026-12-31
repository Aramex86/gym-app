import { cx } from '@shared/libs/cx';
import { formatDecimal } from '@shared/libs/format';
import { WORKOUT_COPY } from '../config/copy';
import { ratingWord, type Rating } from '../config/ratingScale';
import scale from './rating.module.css';
import styles from './SetRow.module.css';

/* features/workout — a finished or coming set in one line.
   With a rating the set is finished and a tap opens it for a correction. */

export interface SetRowProps {
  number: number;
  /** Load in kg; `null` = own body weight. */
  weight: number | null;
  reps: number;
  rating?: Rating;
  onEdit?: () => void;
}

export function SetRow({ number, weight, reps, rating, onEdit }: SetRowProps) {
  const className = cx(scale.scale, styles.row, rating === undefined && styles.next);
  const content = (
    <>
      <span className={styles.number}>{number}</span>
      <span className={styles.load}>
        {weight === null ? WORKOUT_COPY.ownWeight : `${formatDecimal(weight)} кг`} × {reps}
      </span>
      {rating !== undefined && <span className={styles.word}>{ratingWord(rating)}</span>}
    </>
  );
  if (rating === undefined || !onEdit) {
    return (
      <div className={className} data-rating={rating}>
        {content}
      </div>
    );
  }
  return (
    <button type="button" className={className} data-rating={rating} onClick={onEdit}>
      {content}
    </button>
  );
}
