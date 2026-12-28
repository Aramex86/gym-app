import { CheckMark } from '@shared/ui/atoms/CheckMark';
import styles from './ChoiceCard.module.css';

/* features/onboarding — one important choice with a short explanation. Used for the training goal. */

export interface ChoiceCardProps {
  title: string;
  text: string;
  selected: boolean;
  onSelect: () => void;
}

export function ChoiceCard({ title, text, selected, onSelect }: ChoiceCardProps) {
  return (
    <button type="button" className={styles.card} aria-pressed={selected} onClick={onSelect}>
      <span>
        <span className={styles.title}>{title}</span>
        <span className={styles.text}>{text}</span>
      </span>
      <CheckMark checked={selected} tone={selected ? 'dark' : 'light'} />
    </button>
  );
}
