/* shared/libs/format — number formatting of the interface. */

/** Decimal comma, no trailing zeros: 42.5 -> "42,5", 45 -> "45". */
export function formatDecimal(value: number): string {
  return String(Math.round(value * 100) / 100).replace('.', ',');
}

/** Seconds as minutes and seconds: 65 -> "1:05". Never negative. */
export function formatClock(seconds: number): string {
  const total = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
