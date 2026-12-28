import type { ReactNode } from 'react';
import styles from './StatTile.module.css';

/* features/workout-review — a number with its unit, three in a row. */

export interface StatTileProps {
  value: string;
  unit: string;
}

export function StatTile({ value, unit }: StatTileProps) {
  return (
    <div className={styles.tile}>
      <div className={`text-number-md ${styles.value}`}>{value}</div>
      {unit}
    </div>
  );
}

export function StatGrid({ children }: { children: ReactNode }) {
  return <div className={styles.grid}>{children}</div>;
}
