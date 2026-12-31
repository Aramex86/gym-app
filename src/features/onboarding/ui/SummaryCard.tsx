import styles from './SummaryCard.module.css';

/* features/onboarding/ui — one tappable answer card of the summary (screen 6). */

export interface SummaryCardProps {
  label: string;
  value: string;
  detail?: string;
  tone: 'holo' | 'surface';
  onOpen: () => void;
}

/** The whole card is one button that opens the step it summarises. */
export function SummaryCard({ label, value, detail, tone, onOpen }: SummaryCardProps) {
  return (
    <button
      type="button"
      className={`${styles.card} ${tone === 'holo' ? styles.holo : styles.surface}`}
      aria-label={`${label}: ${value}`}
      onClick={onOpen}
    >
      <span className={styles.label}>{label}</span>
      <span className={`${styles.value} text-heading`}>{value}</span>
      {detail !== undefined && <span className={styles.detail}>{detail}</span>}
    </button>
  );
}
