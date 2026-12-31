import { clamp } from '../config/scale';
import styles from './AgeStepper.module.css';

/* features/onboarding/ui — a whole number changed by "−" and "+" (age on screen 2).
   Not shared with features/workout: features never import features. */

export interface AgeStepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  /** Accessible name of the "−" button. */
  minusLabel: string;
  /** Accessible name of the "+" button. */
  plusLabel: string;
  onChange: (value: number) => void;
}

/** Use for a short bounded number with one-step changes. For long ranges use Ruler or Drum. */
export function AgeStepper({ label, value, min, max, minusLabel, plusLabel, onChange }: AgeStepperProps) {
  return (
    <div className={styles.card} role="group" aria-label={label}>
      <span className={styles.label}>{label}</span>
      <button
        type="button"
        className={styles.button}
        aria-label={minusLabel}
        disabled={value <= min}
        onClick={() => onChange(clamp(value - 1, min, max))}
      >
        −
      </button>
      <output className="text-number-lg">{value}</output>
      <button
        type="button"
        className={styles.button}
        aria-label={plusLabel}
        disabled={value >= max}
        onClick={() => onChange(clamp(value + 1, min, max))}
      >
        +
      </button>
    </div>
  );
}
