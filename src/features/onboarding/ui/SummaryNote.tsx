import { Icon, type IconName } from '@shared/ui/atoms/Icon';
import styles from './SummaryNote.module.css';

/* features/onboarding/ui — an icon and one sentence under the summary cards. */

export interface SummaryNoteProps {
  icon: IconName;
  tone: 'mint' | 'sky';
  children: string;
}

/** One note row. The icon is decoration, the sentence carries the meaning. */
export function SummaryNote({ icon, tone, children }: SummaryNoteProps) {
  return (
    <p className={styles.note}>
      <span className={tone === 'mint' ? styles.mint : styles.sky} aria-hidden="true">
        <Icon name={icon} />
      </span>
      <span className={styles.text}>{children}</span>
    </p>
  );
}
