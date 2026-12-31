/* shared/libs/format — number formatting of the interface. */

/** Decimal comma, no trailing zeros: 42.5 -> "42,5", 45 -> "45". */
export function formatDecimal(value: number): string {
  return String(Math.round(value * 100) / 100).replace('.', ',');
}

/**
 * Russian plural form for a count: 1 -> one, 2-4 -> few, 5+ -> many.
 * Teens (11-14) always take `many`. Not for other languages.
 * @param n whole count
 * @param one form for 1, 21, 31... ("минута")
 * @param few form for 2-4, 22-24... ("минуты")
 * @param many form for 0, 5-20, 25-30... ("минут")
 */
export function plural(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n);
  const last = abs % 10;
  const lastTwo = abs % 100;
  if (last === 1 && lastTwo !== 11) return one;
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return few;
  return many;
}

/** Seconds as minutes and seconds: 65 -> "1:05". Never negative. */
export function formatClock(seconds: number): string {
  const total = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
