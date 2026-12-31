/* features/onboarding/config/ranges — limits of the number inputs. */
import { ONBOARDING_STEPS } from '@entities/profile';

export const BODY_MEASURES = {
  height: { label: 'Рост', unit: 'см', min: 140, max: 220 },
  weight: { label: 'Вес', unit: 'кг', min: 40, max: 160 },
} as const;

export const BREAK_MONTHS = { min: 0, max: 36 } as const;

/** Age stepper limits of screen 2. */
export const AGE_RANGE = { label: 'Возраст', min: 16, max: 90 } as const;

/** Values shown while an answer is still null (plan 05, Assumption 1). Goal has no default. */
export const ONBOARDING_DEFAULTS = {
  heightCm: 175,
  weightKg: 75,
  age: 30,
  breakMonths: 6,
  experience: 'intermediate',
} as const;

/** Screens of the whole onboarding. */
export const TOTAL_STEPS = ONBOARDING_STEPS;

/** Last screen that exists; later screens are a placeholder until task 06. */
export const LAST_BUILT_STEP = 3;
