/* features/onboarding/config/ranges — limits of the number inputs. */
export const BODY_MEASURES = {
  height: { label: 'Рост', unit: 'см', min: 140, max: 220 },
  weight: { label: 'Вес', unit: 'кг', min: 40, max: 160 },
} as const;

export const BREAK_MONTHS = { min: 0, max: 36 } as const;
