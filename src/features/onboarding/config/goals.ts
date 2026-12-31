/* features/onboarding/config/goals — the four training goals of screen 1, plan 05 "Fixed values". */
import type { Goal } from '@entities/profile';

export interface GoalOption {
  value: Goal;
  title: string;
  text: string;
}

/** The goal cards in screen order. */
export const GOAL_OPTIONS: readonly GoalOption[] = [
  { value: 'comeback', title: 'Вернуть форму', text: 'Мягкий вход после перерыва' },
  { value: 'mass', title: 'Набрать массу', text: 'Больше подходов и объёма' },
  { value: 'strength', title: 'Стать сильнее', text: 'Большие веса, меньше повторов' },
  { value: 'cut', title: 'Похудеть', text: 'Силовые и короткий отдых' },
];
