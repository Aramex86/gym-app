import { Chip } from '@shared/ui/atoms/Chip';
import styles from './HealthGroup.module.css';

/* features/onboarding/ui — one heading and a grid of toggle tiles (screen 5). */

export interface HealthGroupProps<T extends string> {
  heading: string;
  options: readonly { value: T; label: string }[];
  selected: readonly T[];
  columns: 2 | 3;
  tone: 'pick' | 'warn';
  onToggle: (value: T) => void;
}

/** A named group of tiles. The parent decides the order of the result; this only reports the tapped value. */
export function HealthGroup<T extends string>({ heading, options, selected, columns, tone, onToggle }: HealthGroupProps<T>) {
  return (
    <div className={styles.group}>
      <h2 className={styles.heading}>{heading}</h2>
      <div className={`${styles.grid} ${columns === 3 ? styles.cols3 : styles.cols2}`} role="group" aria-label={heading}>
        {options.map((option) => (
          <Chip key={option.value} look="tile" tone={tone} selected={selected.includes(option.value)} onChange={() => onToggle(option.value)}>
            {option.label}
          </Chip>
        ))}
      </div>
    </div>
  );
}
