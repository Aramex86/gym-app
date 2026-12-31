import type { Goal } from '@entities/profile';
import { Plate } from '@shared/ui/atoms/Plate';
import { GOAL_OPTIONS } from '../config/goals';
import { ONBOARDING_COPY } from '../config/copy';
import { TOTAL_STEPS } from '../config/ranges';
import { ChoiceCard } from './ChoiceCard';
import { StepLayout } from './StepLayout';
import styles from './GoalStep.module.css';

/* features/onboarding/ui — screen 1: the training goal, four cards, one choice. */

export interface GoalStepProps {
  /** null until the user chooses; "Дальше" stays disabled then. */
  value: Goal | null;
  onChange: (goal: Goal) => void;
  onNext: () => void;
  error?: string | null;
}

/** Screen 1 of the onboarding. It has no back button. */
export function GoalStep({ value, onChange, onNext, error }: GoalStepProps) {
  const [first, second] = ONBOARDING_COPY.goalTitle;
  return (
    <StepLayout
      step={1}
      total={TOTAL_STEPS}
      art={<Plate size={300} className={styles.plate} />}
      title={
        <>
          {first}
          <br />
          {second}
        </>
      }
      hint={ONBOARDING_COPY.goalHint}
      nextLabel={ONBOARDING_COPY.next}
      nextDisabled={value === null}
      onNext={onNext}
      error={error}
    >
      {GOAL_OPTIONS.map((option) => (
        <ChoiceCard
          key={option.value}
          title={option.title}
          text={option.text}
          selected={option.value === value}
          onSelect={() => onChange(option.value)}
        />
      ))}
    </StepLayout>
  );
}
