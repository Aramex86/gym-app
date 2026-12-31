import styles from './SegmentedControl.module.css';

/* shared/ui/molecules/SegmentedControl — one choice out of 2 to 4 short options. */

export interface SegmentOption<T extends string | number> {
  value: T;
  label: string;
  /** Spoken name of the option when the short label is not enough ("Нед. 1" -> "Неделя 1"). */
  ariaLabel?: string;
}

export interface SegmentedControlProps<T extends string | number> {
  /** Name of the group for screen readers. */
  label: string;
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

export function SegmentedControl<T extends string | number>({ label, options, value, onChange }: SegmentedControlProps<T>) {
  return (
    <div className={styles.track} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={styles.segment}
          aria-label={option.ariaLabel}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
