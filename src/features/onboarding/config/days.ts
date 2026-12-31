/* features/onboarding/config/days — fixed options and advice of screen 4 (days, minutes, equipment).
   Texts are verbatim from the design kit (copy-texts.md). */
import { SESSION_MINUTES } from '@entities/profile';
import type { Equipment } from '@entities/exercise';

/** The 4 session lengths in SegmentedControl shape. Labels are "45", "60", "75", "90". */
export const MINUTE_OPTIONS = SESSION_MINUTES.map((m) => ({ value: m, label: String(m) }));

/** The 6 equipment chips in screen order ('body-weight' is not asked: it needs no equipment). */
export const EQUIPMENT_OPTIONS: readonly { value: Equipment; label: string }[] = [
  { value: 'barbell', label: 'Штанга' },
  { value: 'dumbbells', label: 'Гантели' },
  { value: 'cables', label: 'Блоки' },
  { value: 'machines', label: 'Тренажёры' },
  { value: 'pull-up-bar', label: 'Турник' },
  { value: 'kettlebells', label: 'Гири' },
];

/** The advice under the day count. It never blocks anything by itself.
    @param count number of chosen days, 0..7 */
export function daysAdvice(count: number): string {
  if (count <= 0) return 'Выбери хотя бы один день';
  if (count === 1) return 'Маловато: лучше от двух до четырёх';
  if (count <= 4) return 'Хорошо для возвращения';
  return 'Многовато: телу нужен отдых';
}
