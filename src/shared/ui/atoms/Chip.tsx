import { cx } from '@shared/libs/cx';
import styles from './Chip.module.css';

/* shared/ui/atoms/Chip — one word that can be on or off.
   tone="avoid": a selected chip means "not allowed". Never mix tones in one group. */

export interface ChipProps {
  children: string;
  selected: boolean;
  onChange: (selected: boolean) => void;
  tone?: 'pick' | 'avoid';
}

export function Chip({ children, selected, onChange, tone = 'pick' }: ChipProps) {
  return (
    <button
      type="button"
      className={cx(styles.chip, tone === 'avoid' && styles.avoid)}
      aria-pressed={selected}
      onClick={() => onChange(!selected)}
    >
      {children}
    </button>
  );
}
