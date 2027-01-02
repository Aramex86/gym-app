/* features/model-plan/config/copy — FSAA features layer text constants for the model-plan flow UI. */

import type { ErrorKind } from '@shared/config/model-gateway';

const KEEP_CURRENT_PLAN = 'Текущий план не изменился.';
const TAKE_READY_TEMPLATE = 'Можно взять готовый шаблон.';

/** All static labels for the model-plan flow. Do not use for unrelated screens. */
export const MODEL_PLAN_COPY = {
  waiting: 'Составляем план…',
  cancel: 'Отменить',
  accept: 'Принять план',
  keepCurrent: 'Оставить текущий',
  takeTemplate: 'Взять шаблон',
  retry: 'Попробовать ещё раз',
  blocked: 'Сначала нужен ответ врача. Ничего не отправлено.',
  codeTitle: 'Код доступа',
  codeText: 'Введи код, чтобы спросить модель.',
  codeWrong: 'Код не подошёл. Введи ещё раз.',
  codeSubmit: 'Продолжить',
  readError: 'Не удалось прочитать данные на телефоне.',
} as const;

/** Error-body texts before the kept-plan statement. Do not use for code-window errors. */
export const MODEL_PLAN_FAILURE_BASE_TEXT: Record<Exclude<ErrorKind, 'wrong_code'>, string> = {
  network: 'Нет сети. Данные сохранены, попробуй позже.',
  timeout: 'Модель не ответила вовремя.',
  invalid_answer: 'Модель прислала неподходящий план.',
  provider_limit: 'Модель сейчас занята, лимит исчерпан.',
  bad_request: 'Не получилось спросить модель.',
  server: 'Не получилось спросить модель.',
};

/** Failure message with the kept-plan suffix chosen by whether a current plan exists. */
export function modelPlanFailureMessage(kind: Exclude<ErrorKind, 'wrong_code'>, hasCurrentPlan: boolean): string {
  const suffix = hasCurrentPlan ? KEEP_CURRENT_PLAN : TAKE_READY_TEMPLATE;
  return `${MODEL_PLAN_FAILURE_BASE_TEXT[kind]} ${suffix}`;
}
