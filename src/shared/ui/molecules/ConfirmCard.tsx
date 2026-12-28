import { CheckMark } from '@shared/ui/atoms/CheckMark';
import styles from './ConfirmCard.module.css';

/* shared/ui/molecules/ConfirmCard — a warning the user has to confirm.
   The caller owns the text and blocks the main button while it is off. */

export interface ConfirmCardProps {
  title: string;
  text: string;
  confirmed: boolean;
  onChange: (confirmed: boolean) => void;
}

export function ConfirmCard({ title, text, confirmed, onChange }: ConfirmCardProps) {
  return (
    <button type="button" className={styles.card} aria-pressed={confirmed} onClick={() => onChange(!confirmed)}>
      <CheckMark checked={confirmed} tone="warn" />
      <span>
        <span className={styles.title}>{title}</span>
        <span className={styles.text}>{text}</span>
      </span>
    </button>
  );
}
