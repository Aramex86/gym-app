/* features/onboarding/config/weekDays — Monday first. */
export const WEEK_DAYS = [
  { value: 'mon', short: 'Пн', full: 'Понедельник' },
  { value: 'tue', short: 'Вт', full: 'Вторник' },
  { value: 'wed', short: 'Ср', full: 'Среда' },
  { value: 'thu', short: 'Чт', full: 'Четверг' },
  { value: 'fri', short: 'Пт', full: 'Пятница' },
  { value: 'sat', short: 'Сб', full: 'Суббота' },
  { value: 'sun', short: 'Вс', full: 'Воскресенье' },
] as const;

export type WeekDay = (typeof WEEK_DAYS)[number]['value'];
