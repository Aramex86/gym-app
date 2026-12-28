/* features/workout/config/step — changes a number by a fixed step without rounding dust. */
export function stepValue(value: number, step: number, direction: 1 | -1, min: number, max: number): number {
  const next = Math.round((value + step * direction) * 100) / 100;
  return Math.min(max, Math.max(min, next));
}
