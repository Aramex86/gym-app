/* features/today/config/copy — fixed texts and links of the Today screen (FSAA features layer).
   The "not enough" texts and links equal features/plan/config/copy.ts on purpose: features never
   import features (plan 08, assumption 8). */
export const START_WORKOUT = 'Начать тренировку';
export const CONTINUE_WORKOUT = 'Продолжить тренировку';

export const TODAY_COPY = {
  restTitle: 'День отдыха',
  doneTitle: 'Готово на сегодня',
  /** date = "среда, 30 декабря" */
  next: (title: string, date: string) => `Следующая: ${title}, ${date}`,
  noneLeft: 'Тренировок в плане больше нет',
  overTitle: 'План закончился',
  overText: '4 недели позади',
  overButton: 'Открыть план',
  shortTitle: 'Не хватает упражнений',
  shortText: 'Добавь оборудование или проверь, что беречь.',
  shortButton: 'Выбрать оборудование',
  growthCaption: (name: string) => `Сегодня тяжелее: ${name}`,
  // WHY: plan 08 assumption 7 - texts below are not in the kit; the owner may replace them.
  readError: 'Не удалось прочитать данные на телефоне.',
  weekLabel: 'Неделя',
} as const;

/** Session length in minutes -> spoken text. Other values go through sessionTime(). */
export const SESSION_TIME: Record<number, string> = {
  45: 'около 45 минут',
  60: 'около часа',
  75: 'около 75 минут',
  90: 'около полутора часов',
};

/** Monday first. */
export const WEEKDAY_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'] as const;
/** Monday first. */
export const WEEKDAY_LONG = [
  'понедельник',
  'вторник',
  'среда',
  'четверг',
  'пятница',
  'суббота',
  'воскресенье',
] as const;
export const MONTH_GENITIVE = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
] as const;

export const WORKOUT_LINK = '/workout';
export const PLAN_LINK = '/plan';
export const EQUIPMENT_STEP_LINK = '/onboarding?step=4';
export const SUMMARY_LINK = '/onboarding?step=6';
