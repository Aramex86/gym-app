/* tests for DaysStep — count, advice, blocked button, chips and minutes. */
import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { WeekDay } from '../config/weekDays';
import { DaysStep } from '../ui/DaysStep';

const noop = () => {};
const DAYS: WeekDay[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const render = (days: WeekDay[], equipment: ('barbell' | 'dumbbells')[] = ['barbell']) =>
  html(<DaysStep days={days} minutes={60} equipment={equipment} onChange={noop} onBack={noop} onNext={noop} />);
/** The main button's tag, to read its disabled attribute. */
const mainButton = (markup: string) => markup.match(/<button[^>]*>Дальше<\/button>/)?.[0] ?? '';

describe('DaysStep', () => {
  it('shows the step, the count and the advice for 3 days', () => {
    const markup = render(['mon', 'wed', 'fri']);
    expect(markup).toContain('4 из 6');
    expect(markup).toContain('дня в неделю');
    expect(markup).toContain('Хорошо для возвращения');
    expect(mainButton(markup)).not.toContain('disabled');
  });

  it('blocks "Дальше" with no day', () => {
    const markup = render([]);
    expect(markup).toContain('Выбери хотя бы один день');
    expect(mainButton(markup)).toContain('disabled');
  });

  it('blocks "Дальше" with a day but no equipment', () => {
    expect(mainButton(render(['mon'], []))).toContain('disabled');
  });

  it('warns about too many days without blocking', () => {
    const markup = render(DAYS);
    expect(markup).toContain('Многовато: телу нужен отдых');
    expect(mainButton(markup)).not.toContain('disabled');
  });

  it('lists the 6 equipment chips in order and presses the chosen minutes', () => {
    const markup = render(['mon']);
    const labels = ['Штанга', 'Гантели', 'Блоки', 'Тренажёры', 'Турник', 'Гири'];
    const positions = labels.map((label) => markup.indexOf(`>${label}</button>`));
    expect(positions.every((p) => p > 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(markup).toMatch(/aria-pressed="true"[^>]*>60</);
  });
});
