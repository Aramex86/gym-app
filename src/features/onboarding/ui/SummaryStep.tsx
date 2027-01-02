import type { OnboardingDraft } from '@entities/profile';
import { ONBOARDING_COPY } from '../config/copy';
import { TOTAL_STEPS } from '../config/ranges';
import { summaryCards, type SummaryCardData } from '../model/summary';
import { StepLayout } from './StepLayout';
import { SummaryCard } from './SummaryCard';
import { SummaryNote } from './SummaryNote';
import styles from './SummaryStep.module.css';

/* features/onboarding/ui — screen 6: the five answers as tappable cards, notes and "Составить план". */

export interface SummaryStepProps {
  draft: OnboardingDraft;
  saving: boolean;
  onOpenStep: (step: 1 | 2 | 3 | 4 | 5) => void;
  onBack: () => void;
  onFinish: () => void;
  error?: string | null;
}

/** Screen 6 of the onboarding. Not for use outside OnboardingFlow. */
export function SummaryStep({ draft, saving, onOpenStep, onBack, onFinish, error }: SummaryStepProps) {
  const [first, ...rest] = summaryCards(draft);
  const card = (data: SummaryCardData) => (
    <SummaryCard
      key={data.step}
      label={data.label}
      value={data.value}
      detail={data.detail}
      tone={data.tone}
      onOpen={() => onOpenStep(data.step)}
    />
  );

  return (
    <StepLayout
      step={6}
      total={TOTAL_STEPS}
      onBack={onBack}
      title={ONBOARDING_COPY.summaryTitle}
      hint=""
      nextLabel={ONBOARDING_COPY.makePlan}
      nextDisabled={saving}
      onNext={onFinish}
      error={error}
    >
      <div className={styles.body}>
        {card(first)}
        <div className={styles.grid}>{rest.map(card)}</div>
        <div className={styles.note}>
          <SummaryNote icon="progress" tone="mint">
            {ONBOARDING_COPY.noteLightWeeks}
          </SummaryNote>
          <SummaryNote icon="lock" tone="sky">
            {ONBOARDING_COPY.noteModel}
          </SummaryNote>
        </div>
      </div>
    </StepLayout>
  );
}
