import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@shared/ui/atoms/Icon';
import { cx } from '@shared/libs/cx';
import styles from './ListRow.module.css';

/* shared/ui/molecules/ListRow — a line that opens another screen. The whole row is the link.
   Alone it is a card: small caption, bold value. Inside ListGroup: name left, value right. */

export interface ListRowProps {
  to: string;
  caption: string;
  value: string;
  /** `growth` paints the value mint. */
  tone?: 'plain' | 'growth';
}

export function ListRow({ to, caption, value, tone = 'plain' }: ListRowProps) {
  return (
    <Link to={to} className={styles.row}>
      <span className={styles.caption}>{caption}</span>
      <span className={cx(styles.value, tone === 'growth' && styles.growth)}>{value}</span>
      <Icon name="forward" size={20} />
    </Link>
  );
}

export function ListGroup({ children }: { children: ReactNode }) {
  return <div className={styles.group}>{children}</div>;
}
