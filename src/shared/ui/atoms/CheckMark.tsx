import { cx } from '@shared/libs/cx';
import { Icon } from './Icon';
import styles from './CheckMark.module.css';

/* shared/ui/atoms/CheckMark — the visual check of a selectable card or row.
   Decoration only: the control around it carries aria-pressed. */

export interface CheckMarkProps {
  checked: boolean;
  /** `light` on dark cards, `dark` on the holo gradient, `warn` in a confirmation. */
  tone?: 'light' | 'dark' | 'warn';
}

export function CheckMark({ checked, tone = 'light' }: CheckMarkProps) {
  return (
    <span className={cx(styles.mark, styles[tone], checked && styles.checked)} aria-hidden="true">
      <Icon name="check" size={18} />
    </span>
  );
}
