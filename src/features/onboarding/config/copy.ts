/* features/onboarding/config/copy — fixed texts of onboarding screens 1-3.
   Verbatim from the design kit (copy-texts.md); the four error and placeholder
   texts are not in the kit and wait for the owner (plan 05, Assumptions 3-4). */

export const ONBOARDING_COPY = {
  next: 'Дальше',
  back: 'Назад',
  goalTitle: ['Зачем идёшь', 'в зал?'],
  goalHint: 'Выбери главное. От цели зависит весь план.',
  bodyTitle: 'Твои параметры',
  bodyHint: 'Двигай шкалу пальцем.',
  ageMinus: 'Меньше',
  agePlus: 'Больше',
  breakTitle: 'Сколько месяцев ты не ходил?',
  breakHint: 'Чем дольше перерыв, тем легче начнём.',
  experienceLabel: 'Опыт до перерыва',
  loadError: 'Не удалось прочитать ответы на телефоне. Закрой приложение и открой снова.',
  saveError: 'Ответ не сохранился. Попробуй ещё раз.',
  gateError: 'Не удалось прочитать профиль на телефоне.',
  laterSteps: 'Следующие шаги появятся в следующей версии.',
} as const;
