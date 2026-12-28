import type { ButtonHTMLAttributes } from 'react';
import { cx } from '@shared/libs/cx';
import styles from './Button.module.css';

/* shared/ui/atoms/Button — starts an action. One `main` or `model` button per screen.
   `model` is only for sending data to the model or accepting its result. */

export type ButtonVariant = 'main' | 'model' | 'quiet' | 'outline' | 'danger';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

export function Button({ variant = 'main', type = 'button', className, ...rest }: ButtonProps) {
  return <button type={type} className={cx(styles.button, styles[variant], className)} {...rest} />;
}
