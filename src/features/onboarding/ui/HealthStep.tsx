import type { SoreArea } from '@entities/exercise';
import type { DoctorFlag, OnboardingDraft } from '@entities/profile';
import { ConfirmCard } from '@shared/ui/molecules/ConfirmCard';
import { ONBOARDING_COPY } from '../config/copy';
import { DOCTOR_OPTIONS, HEALTH_DETAILS_MAX, SORE_AREA_OPTIONS } from '../config/health';
import { TOTAL_STEPS } from '../config/ranges';
import { toggleDoctor } from '../model/flow';
import { HealthGroup } from './HealthGroup';
import { StepLayout } from './StepLayout';
import styles from './HealthStep.module.css';

/* features/onboarding/ui — screen 5: sore areas, doctor group with its confirmation card, free details.
   While a doctor tile is chosen and not confirmed, the main button is disabled and says so. */

export interface HealthStepProps {
  soreAreas: SoreArea[];
  doctorFlags: DoctorFlag[];
  doctorConfirmed: boolean;
  healthDetails: string;
  onChange: (patch: Partial<OnboardingDraft>) => void;
  onBack: () => void;
  onNext: () => void;
  error?: string | null;
}

/** Screen 5 of the onboarding. Not for use outside OnboardingFlow. */
export function HealthStep({ soreAreas, doctorFlags, doctorConfirmed, healthDetails, onChange, onBack, onNext, error }: HealthStepProps) {
  const blocked = doctorFlags.length > 0 && !doctorConfirmed;
  const toggleArea = (area: SoreArea) =>
    onChange({
      soreAreas: SORE_AREA_OPTIONS.map((o) => o.value).filter((v) => (v === area ? !soreAreas.includes(v) : soreAreas.includes(v))),
    });

  return (
    <StepLayout
      step={5}
      total={TOTAL_STEPS}
      onBack={onBack}
      title={ONBOARDING_COPY.healthTitle}
      hint={ONBOARDING_COPY.healthHint}
      nextLabel={blocked ? ONBOARDING_COPY.doctorFirst : ONBOARDING_COPY.next}
      nextDisabled={blocked}
      onNext={onNext}
      error={error}
    >
      <div className={styles.body}>
        <HealthGroup
          heading={ONBOARDING_COPY.soreLabel}
          options={SORE_AREA_OPTIONS}
          selected={soreAreas}
          columns={3}
          tone="pick"
          onToggle={toggleArea}
        />
        <HealthGroup
          heading={ONBOARDING_COPY.doctorLabel}
          options={DOCTOR_OPTIONS}
          selected={doctorFlags}
          columns={2}
          tone="warn"
          onToggle={(flag) => onChange(toggleDoctor({ doctorFlags }, flag))}
        />
        {doctorFlags.length > 0 && (
          <ConfirmCard
            title={ONBOARDING_COPY.doctorConfirmTitle}
            text={ONBOARDING_COPY.doctorConfirmText}
            confirmed={doctorConfirmed}
            onChange={(confirmed) => onChange({ doctorConfirmed: confirmed })}
          />
        )}
        <textarea
          className={styles.details}
          aria-label={ONBOARDING_COPY.detailsLabel}
          placeholder={ONBOARDING_COPY.detailsPlaceholder}
          maxLength={HEALTH_DETAILS_MAX}
          value={healthDetails}
          onChange={(event) => onChange({ healthDetails: event.target.value.slice(0, HEALTH_DETAILS_MAX) })}
        />
      </div>
    </StepLayout>
  );
}
