/* features/onboarding/config/months — Russian wording of a number of months. */

/** "6 месяцев", "1 месяц", "2 месяца": the plural follows the Russian rule.
    @param n whole number of months, 0 or more */
export function monthsText(n: number): string {
  const lastTwo = n % 100;
  const last = n % 10;
  let word = 'месяцев';
  if (lastTwo < 11 || lastTwo > 14) {
    if (last === 1) word = 'месяц';
    else if (last >= 2 && last <= 4) word = 'месяца';
  }
  return `${n} ${word}`;
}

/** Short row label for the drum: "6 мес.". */
export function monthRowLabel(n: number): string {
  return `${n} мес.`;
}
