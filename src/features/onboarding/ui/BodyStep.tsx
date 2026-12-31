import { AGE_RANGE, BODY_MEASURES, TOTAL_STEPS } from '../config/ranges';
import { ONBOARDING_COPY } from '../config/copy';
import { AgeStepper } from './AgeStepper';
import { Ruler } from './Ruler';
import { StepLayout } from './StepLayout';

/* features/onboarding/ui — screen 2: height and weight on rulers, age by minus and plus. */

export interface BodyStepProps {
  /** Values arrive already filled with defaults by the caller. */
  heightCm: number;
  weightKg: number;
  age: number;
  onChange: (patch: { heightCm?: number; weightKg?: number; age?: number }) => void;
  onBack: () => void;
  onNext: () => void;
  error?: string | null;
}

/** Screen 2 of the onboarding. "Дальше" is never disabled: every value has a default. */
export function BodyStep({ heightCm, weightKg, age, onChange, onBack, onNext, error }: BodyStepProps) {
  return (
    <StepLayout
      step={2}
      total={TOTAL_STEPS}
      onBack={onBack}
      title={ONBOARDING_COPY.bodyTitle}
      hint={ONBOARDING_COPY.bodyHint}
      nextLabel={ONBOARDING_COPY.next}
      onNext={onNext}
      error={error}
    >
      <Ruler {...BODY_MEASURES.height} value={heightCm} onChange={(value) => onChange({ heightCm: value })} />
      <Ruler {...BODY_MEASURES.weight} value={weightKg} onChange={(value) => onChange({ weightKg: value })} />
      <AgeStepper
        label={AGE_RANGE.label}
        min={AGE_RANGE.min}
        max={AGE_RANGE.max}
        minusLabel={ONBOARDING_COPY.ageMinus}
        plusLabel={ONBOARDING_COPY.agePlus}
        value={age}
        onChange={(value) => onChange({ age: value })}
      />
    </StepLayout>
  );
}
