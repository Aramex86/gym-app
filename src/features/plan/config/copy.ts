/* features/plan/config/copy — fixed texts and links of the plan screen (FSAA feature config).
   Texts are verbatim from the design kit (copy-texts.md), except readError (plan 07, assumption 6). */
import type { WeekDay } from '@entities/profile';
import { PLAN_WEEKS } from '@entities/plan';

export const PLAN_COPY = {
  introSubtitle: 'Вводная неделя: лёгкие веса',
  currentSubtitle: (week: number) => `Сейчас неделя ${week}, обычные веса`,
  otherSubtitle: (week: number) => `Неделя ${week}, обычные веса`,
  weeksLabel: 'Недели',
  shortTitle: 'Не хватает упражнений',
  shortText: 'Добавь оборудование или проверь, что беречь.',
  shortButton: 'Выбрать оборудование',
  askModel: 'Пересмотреть план с моделью',
  readError: 'Не удалось прочитать план на телефоне.',
  bodyWeight: 'Свой вес',
} as const;

/** Options of the week switch: short label, spoken label. */
export const WEEK_OPTIONS = PLAN_WEEKS.map((week) => ({
  value: week,
  label: `Нед. ${week}`,
  ariaLabel: `Неделя ${week}`,
}));

/** Short day names on the day badge. */
export const WEEKDAY_SHORT: Record<WeekDay, string> = {
  mon: 'Пн',
  tue: 'Вт',
  wed: 'Ср',
  thu: 'Чт',
  fri: 'Пт',
  sat: 'Сб',
  sun: 'Вс',
};

/** Onboarding step 4 (days and equipment). */
export const EQUIPMENT_STEP_LINK = '/onboarding?step=4';
/** Onboarding summary, where "Составить план" is. */
export const SUMMARY_LINK = '/onboarding?step=6';
