import { Button } from '@shared/ui/atoms/Button';
import { WORKOUT_COPY } from '../config/copy';
import type { Rating } from '../config/ratingScale';
import { NumberField } from './NumberField';
import { RatingBar } from './RatingBar';
import styles from './ActiveSet.module.css';

/* features/workout — the set the user is doing now. Values come filled in from the plan,
   so one tap on the button is enough. The parent saves the set in onDone. */

export interface ActiveSetValue {
  /** kg; `null` = own body weight, the weight field is hidden. */
  weight: number | null;
  reps: number;
  rating: Rating;
}

export interface ActiveSetProps {
  value: ActiveSetValue;
  weightStep: number;
  onChange: (value: ActiveSetValue) => void;
  onDone: () => void;
  /** Main button text. Default 'Подход готов'; a correction passes 'Сохранить'. */
  submitLabel?: string;
}

export function ActiveSet({ value, weightStep, onChange, onDone, submitLabel = WORKOUT_COPY.done }: ActiveSetProps) {
  return (
    <div className={styles.card}>
      <div className={styles.numbers}>
        {value.weight !== null && (
          <NumberField
            label="Вес"
            unit="кг"
            value={value.weight}
            step={weightStep}
            min={0}
            max={500}
            lessLabel={WORKOUT_COPY.lessWeight}
            moreLabel={WORKOUT_COPY.moreWeight}
            onChange={(weight) => onChange({ ...value, weight })}
          />
        )}
        <NumberField
          label="Повторы"
          unit="раз"
          value={value.reps}
          step={1}
          lessLabel={WORKOUT_COPY.lessReps}
          moreLabel={WORKOUT_COPY.moreReps}
          min={0}
          max={100}
          onChange={(reps) => onChange({ ...value, reps })}
        />
      </div>
      <RatingBar value={value.rating} onChange={(rating) => onChange({ ...value, rating })} />
      <Button onClick={onDone}>{submitLabel}</Button>
    </div>
  );
}
