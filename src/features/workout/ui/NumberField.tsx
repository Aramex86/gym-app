import { cx } from '@shared/libs/cx';
import { formatDecimal } from '@shared/libs/format';
import { stepValue } from '../config/step';
import styles from './NumberField.module.css';

/* features/workout — a number changed by a fixed step. The step of a weight belongs to the exercise. */

export interface NumberFieldProps {
  label: string;
  unit: string;
  value: number;
  step: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

export function NumberField({ label, unit, value, step, min, max, onChange }: NumberFieldProps) {
  const text = formatDecimal(value);
  return (
    <div className={styles.field} role="group" aria-label={label}>
      <output className={cx('text-number-lg', 'text-holo', styles.value, text.length > 4 && styles.long)}>{text}</output>
      <div className={styles.controls}>
        <button
          type="button"
          className={styles.step}
          aria-label={`${label}: меньше`}
          disabled={value <= min}
          onClick={() => onChange(stepValue(value, step, -1, min, max))}
        >
          −
        </button>
        <span className={styles.unit}>{unit}</span>
        <button
          type="button"
          className={styles.step}
          aria-label={`${label}: больше`}
          disabled={value >= max}
          onClick={() => onChange(stepValue(value, step, 1, min, max))}
        >
          +
        </button>
      </div>
    </div>
  );
}
