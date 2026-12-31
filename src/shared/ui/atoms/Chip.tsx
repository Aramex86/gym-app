import { cx } from '@shared/libs/cx';
import styles from './Chip.module.css';

/* shared/ui/atoms/Chip — one word that can be on or off.
   tone="avoid": a selected chip means "not allowed". tone="warn": a selected chip means "needs a doctor".
   Never mix tones in one group. look="tile": a wide square-ish tile for a grid (plan 06 step 2). */

export interface ChipProps {
  children: string;
  selected: boolean;
  onChange: (selected: boolean) => void;
  /** Colour of the selected state. Default 'pick'. */
  tone?: 'pick' | 'avoid' | 'warn';
  /** Shape: 'pill' (default, a word in a row) or 'tile' (fills its grid cell). */
  look?: 'pill' | 'tile';
}

/** A toggle. Use `look="tile"` inside a grid; do not use it for a free-flowing row of words. */
export function Chip({ children, selected, onChange, tone = 'pick', look = 'pill' }: ChipProps) {
  return (
    <button
      type="button"
      className={cx(
        styles.chip,
        look === 'tile' && styles.tile,
        tone === 'avoid' && styles.avoid,
        tone === 'warn' && styles.warn,
      )}
      aria-pressed={selected}
      onClick={() => onChange(!selected)}
    >
      {children}
    </button>
  );
}
