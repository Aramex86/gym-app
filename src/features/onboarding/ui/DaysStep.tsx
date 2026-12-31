import type { Equipment } from '@entities/exercise';
import type { OnboardingDraft } from '@entities/profile';
import { Chip } from '@shared/ui/atoms/Chip';
import { SegmentedControl } from '@shared/ui/molecules/SegmentedControl';
import { ONBOARDING_COPY } from '../config/copy';
import { EQUIPMENT_OPTIONS, MINUTE_OPTIONS, daysAdvice } from '../config/days';
import { daysWord } from '../config/plural';
import { TOTAL_STEPS } from '../config/ranges';
import type { WeekDay } from '../config/weekDays';
import { DayPicker } from './DayPicker';
import { StepLayout } from './StepLayout';
import styles from './DaysStep.module.css';

/* features/onboarding/ui — screen 4: how many days (with a soft advice), session minutes,
   equipment. Only 0 days or 0 equipment block "Дальше"; the advice never does. */

export interface DaysStepProps {
  days: WeekDay[];
  minutes: number;
  equipment: Equipment[];
  onChange: (patch: Partial<Pick<OnboardingDraft, 'days' | 'minutes' | 'equipment'>>) => void;
  onBack: () => void;
  onNext: () => void;
  error?: string | null;
}

/** Screen 4 of the onboarding. Not for use outside OnboardingFlow. */
export function DaysStep({ days, minutes, equipment, onChange, onBack, onNext, error }: DaysStepProps) {
  const toggleEquipment = (item: Equipment, on: boolean) =>
    onChange({
      equipment: EQUIPMENT_OPTIONS.map((o) => o.value).filter((v) => (v === item ? on : equipment.includes(v))),
    });

  return (
    <StepLayout
      step={4}
      total={TOTAL_STEPS}
      onBack={onBack}
      title={ONBOARDING_COPY.daysTitle}
      hint=""
      nextLabel={ONBOARDING_COPY.next}
      nextDisabled={days.length === 0 || equipment.length === 0}
      onNext={onNext}
      error={error}
    >
      <div className={styles.count}>
        <p className={`${styles.number} text-number-hero text-holo`}>{days.length}</p>
        <p className={styles.unit}>{`${daysWord(days.length)} ${ONBOARDING_COPY.daysPerWeek}`}</p>
        <p className={styles.advice} aria-live="polite">
          {daysAdvice(days.length)}
        </p>
        <div className={styles.picker}>
          <DayPicker value={days} onChange={(value) => onChange({ days: value })} />
        </div>
      </div>
      <h2 className={styles.label}>{ONBOARDING_COPY.minutesLabel}</h2>
      <SegmentedControl
        label={ONBOARDING_COPY.minutesLabel}
        options={MINUTE_OPTIONS}
        value={minutes}
        onChange={(value) => onChange({ minutes: value })}
      />
      <h2 className={styles.label}>{ONBOARDING_COPY.equipmentLabel}</h2>
      <div className={styles.chips}>
        {EQUIPMENT_OPTIONS.map((option) => (
          <Chip key={option.value} selected={equipment.includes(option.value)} onChange={(on) => toggleEquipment(option.value, on)}>
            {option.label}
          </Chip>
        ))}
      </div>
    </StepLayout>
  );
}
