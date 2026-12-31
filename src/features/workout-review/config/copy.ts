/* features/workout-review/config/copy — kit texts of the review screen (FSAA features config). */
import { formatDecimal, plural } from '@shared/libs/format';

/** Texts of the review screen; `weight` and `reps` build the "from → to" line of a change row. */
export const REVIEW_COPY = {
  title: 'Новые веса',
  noChange: 'Без изменений',
  pain: 'Болело, без прибавки',
  nothing: 'Всё остаётся как было',
  lastOfPlan: 'Это была последняя тренировка плана',
  planIsNewer: 'План уже новый, его веса не меняются',
  accept: 'Принять',
  saveError: 'Не удалось сохранить. Попробуй ещё раз.',
  // WHY: not in the kit - same words as the Today read error.
  readError: 'Не удалось прочитать данные на телефоне.',
  weight: (from: number, to: number) => `${formatDecimal(from)} → ${formatDecimal(to)} кг`,
  reps: (from: number, to: number) =>
    `${from} → ${to} ${plural(to, 'повтор', 'повтора', 'повторов')}`,
} as const;
