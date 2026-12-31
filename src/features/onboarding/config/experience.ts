/* features/onboarding/config/experience — experience levels of screen 3, plan 05 "Fixed values".
   The shape fits SegmentedControl's SegmentOption (`value`, `label`); `text` is the explanation line. */
import type { Experience } from '@entities/profile';

export interface ExperienceOption {
  value: Experience;
  label: string;
  text: string;
}

/** The three levels in screen order. */
export const EXPERIENCE_OPTIONS: readonly ExperienceOption[] = [
  { value: 'beginner', label: 'Новичок', text: 'Почти не ходил, упражнения знаю плохо.' },
  { value: 'intermediate', label: 'Средний', text: 'Ходил регулярно, знаю основные упражнения.' },
  { value: 'advanced', label: 'Опытный', text: 'Тренировался годами, уверенно работаю со свободным весом.' },
];
