import type { ReactNode } from 'react';
import { Button } from '@shared/ui/atoms/Button';
import { StepHeader } from './StepHeader';
import styles from './StepLayout.module.css';

/* features/onboarding/ui — the frame of one onboarding screen: header, optional art,
   title, hint, content, error line, and "Дальше" pinned at the bottom. */

export interface StepLayoutProps {
  step: number;
  total: number;
  /** Not given on screen 1: no back button. */
  onBack?: () => void;
  /** Decoration above the title (screen 1 passes the Plate). Hidden from screen readers. */
  art?: ReactNode;
  title: ReactNode;
  /** Empty string omits the hint line. */
  hint: string;
  children?: ReactNode;
  nextLabel: string;
  nextDisabled?: boolean;
  onNext: () => void;
  /** Shown as an alert right above the button. */
  error?: string | null;
}

/** Use for every onboarding screen so header, spacing and the bottom button stay the same.
    Not for screens outside the onboarding. */
export function StepLayout({
  step,
  total,
  onBack,
  art,
  title,
  hint,
  children,
  nextLabel,
  nextDisabled = false,
  onNext,
  error,
}: StepLayoutProps) {
  return (
    <section className={styles.layout}>
      <StepHeader step={step} total={total} onBack={onBack} />
      {art && (
        <div className={styles.art} aria-hidden="true">
          {art}
        </div>
      )}
      <h1 className="text-title">{title}</h1>
      {hint !== '' && <p className={styles.hint}>{hint}</p>}
      <div className={styles.body}>{children}</div>
      <div className={styles.footer}>
        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
        <Button variant="main" disabled={nextDisabled} onClick={onNext} className={styles.next}>
          {nextLabel}
        </Button>
      </div>
    </section>
  );
}
