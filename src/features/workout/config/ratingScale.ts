/* features/workout/config/ratingScale — how hard a set was. The word is always shown next to the colour. */
export const RATING_SCALE = [
  { value: 1, word: 'Очень легко' },
  { value: 2, word: 'Легко' },
  { value: 3, word: 'Нормально' },
  { value: 4, word: 'Тяжело' },
  { value: 5, word: 'На пределе' },
] as const;

export type Rating = (typeof RATING_SCALE)[number]['value'];

export const DEFAULT_RATING: Rating = 3;

export function ratingWord(rating: Rating): string {
  return RATING_SCALE[rating - 1]!.word;
}
