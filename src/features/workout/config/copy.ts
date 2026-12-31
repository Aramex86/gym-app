/* features/workout/config/copy — all texts and links of the workout screen (FSAA features layer).
   Texts come from tasks/09-workout-screen/design/kit/copy-texts.md. */
import { plural } from '@shared/libs/format';

export const WORKOUT_COPY = {
  back: 'Назад',
  pain: 'Болит',
  progress: (n: number, total: number) => `Упражнение ${n} из ${total}`,
  minutes: (n: number) => `${n} ${plural(n, 'минута', 'минуты', 'минут')}`,
  done: 'Подход готов',
  save: 'Сохранить',
  next: 'Следующее упражнение',
  finish: 'Закончить тренировку',
  painNext: 'Отмечено: болит. Переходи к следующему упражнению.',
  painLast: 'Отмечено: болит. Можно закончить тренировку.',
  confirm: 'Остались подходы. Закончить тренировку?',
  confirmYes: 'Закончить',
  confirmNo: 'Продолжить',
  saveError: 'Не удалось сохранить. Попробуй ещё раз.',
  // WHY: not in the kit - same words as the Today read error (features never import features).
  readError: 'Не удалось прочитать данные на телефоне.',
  ownWeight: 'Свой вес',
  lessWeight: 'Меньше вес',
  moreWeight: 'Больше вес',
  lessReps: 'Меньше повторов',
  moreReps: 'Больше повторов',
} as const;

export const TODAY_LINK = '/';
export const REVIEW_LINK = '/review';

/** Step used only when a weighted plan exercise is missing in the catalogue. */
export const FALLBACK_WEIGHT_STEP_KG = 2.5;
