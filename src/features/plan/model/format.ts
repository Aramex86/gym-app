/* features/plan/model/format — text of the numbers on the plan screen (FSAA feature model). Pure. */
import { formatDecimal } from '@shared/libs/format';
import { PLAN_COPY } from '../config/copy';

/** "37,5 кг, 4 × 8"; a null weight reads "Свой вес, 4 × 10".
    @param weightKg catalogue weight, null = own body weight */
export function formatLoad(weightKg: number | null, sets: number, reps: number): string {
  const weight = weightKg === null ? PLAN_COPY.bodyWeight : `${formatDecimal(weightKg)} кг`;
  return `${weight}, ${sets} × ${reps}`;
}

/** Russian plural of "упражнение": 1 "1 упражнение", 4 "4 упражнения", 5 "5 упражнений", 11 "11 упражнений", 21 "21 упражнение". */
export function exerciseCount(n: number): string {
  const last = n % 10;
  const tens = n % 100;
  if (tens >= 11 && tens <= 14) return `${n} упражнений`;
  if (last === 1) return `${n} упражнение`;
  if (last >= 2 && last <= 4) return `${n} упражнения`;
  return `${n} упражнений`;
}
