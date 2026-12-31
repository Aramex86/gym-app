import type { Experience } from '@entities/profile';
import { SegmentedControl } from '@shared/ui/molecules/SegmentedControl';
import { ONBOARDING_COPY } from '../config/copy';
import { EXPERIENCE_OPTIONS } from '../config/experience';
import { monthRowLabel, monthsText } from '../config/months';
import { BREAK_MONTHS, TOTAL_STEPS } from '../config/ranges';
import { Drum } from './Drum';
import { StepLayout } from './StepLayout';
import styles from './BreakStep.module.css';

/* features/onboarding/ui — screen 3: months of break on a drum, experience in 3 segments
   with one line that explains the chosen level. */

export interface BreakStepProps {
  breakMonths: number;
  experience: Experience;
  onChange: (patch: { breakMonths?: number; experience?: Experience }) => void;
  onBack: () => void;
  onNext: () => void;
  error?: string | null;
}

/** Screen 3 of the onboarding. "Дальше" is never disabled: both answers have defaults. */
export function BreakStep({ breakMonths, experience, onChange, onBack, onNext, error }: BreakStepProps) {
  const chosen = EXPERIENCE_OPTIONS.find((option) => option.value === experience);
  return (
    <StepLayout
      step={3}
      total={TOTAL_STEPS}
      onBack={onBack}
      title={ONBOARDING_COPY.breakTitle}
      hint={ONBOARDING_COPY.breakHint}
      nextLabel={ONBOARDING_COPY.next}
      onNext={onNext}
      error={error}
    >
      <Drum
        label={ONBOARDING_COPY.breakTitle}
        valueText={monthsText(breakMonths)}
        {...BREAK_MONTHS}
        value={breakMonths}
        rowLabel={monthRowLabel}
        onChange={(value) => onChange({ breakMonths: value })}
      />
      <h2 className={styles.label}>{ONBOARDING_COPY.experienceLabel}</h2>
      <SegmentedControl
        label={ONBOARDING_COPY.experienceLabel}
        options={EXPERIENCE_OPTIONS}
        value={experience}
        onChange={(value) => onChange({ experience: value })}
      />
      <p className={styles.explain}>{chosen?.text}</p>
    </StepLayout>
  );
}
