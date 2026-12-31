/* features/onboarding/config/plural — Russian plural forms of the words screens 4 and 6 show. */

/** Picks the word form by the Russian rule: 1 / 2-4 / the rest (11-14 are "the rest").
    @param n whole number, 0 or more
    @returns only the word, without the number */
export function plural(n: number, one: string, few: string, many: string): string {
  const lastTwo = n % 100;
  const last = n % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return many;
  if (last === 1) return one;
  if (last >= 2 && last <= 4) return few;
  return many;
}

/** "день", "дня", "дней" for a count of training days. */
export function daysWord(n: number): string {
  return plural(n, 'день', 'дня', 'дней');
}

/** "35 лет", "21 год", "22 года". */
export function ageText(n: number): string {
  return `${n} ${plural(n, 'год', 'года', 'лет')}`;
}
