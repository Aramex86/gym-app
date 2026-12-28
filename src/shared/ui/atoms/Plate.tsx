import { cx } from '@shared/libs/cx';
import styles from './Plate.module.css';

/* shared/ui/atoms/Plate — the ornament of the app: a disc with light on its rims.
   Decoration only. `busy` turns it, only while something is being waited for. */

export interface PlateProps {
  size?: number;
  busy?: boolean;
  className?: string;
}

export function Plate({ size = 260, busy = false, className }: PlateProps) {
  return (
    <div className={cx(styles.outer, busy && styles.busy, className)} style={{ width: size, height: size }} aria-hidden="true">
      <div className={styles.face}>
        <div className={styles.inner}>
          <div className={styles.well}>
            <div className={styles.core}>
              <div className={styles.hole} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
