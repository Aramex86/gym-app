import type { ButtonHTMLAttributes } from 'react';
import { cx } from '@shared/libs/cx';
import { Icon, type IconName } from './Icon';
import styles from './IconButton.module.css';

/* shared/ui/atoms/IconButton — round button with an icon only.
   `label` is required: it is the only name a screen reader gets. */

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label'> {
  icon: IconName;
  label: string;
}

export function IconButton({ icon, label, type = 'button', className, ...rest }: IconButtonProps) {
  return (
    <button type={type} className={cx(styles.button, className)} {...rest} aria-label={label}>
      <Icon name={icon} />
    </button>
  );
}
