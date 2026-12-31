/* tests for features/today/ui/TodayView — ready, rest, error and loading states with a mocked hook. */
import { renderToStaticMarkup as html } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { TodayState } from '../model/load';
import type { WeekStripDay } from '../model/today';

vi.mock('react-router-dom', async (original) => ({
  ...(await original<typeof import('react-router-dom')>()),
  useNavigate: () => vi.fn(),
}));

let mocked: TodayState = { kind: 'loading' };
vi.mock('../model/useToday', () => ({ useToday: () => mocked }));

const { TodayView } = await import('../ui/TodayView');

const week: WeekStripDay[] = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((label, i) => ({
  key: `2027-01-${11 + i}`,
  label,
  day: 11 + i,
  workout: i === 0,
  today: i === 0,
}));
const start = { title: 'Грудь и спина', details: '2 упражнения, около часа', action: { label: 'Начать тренировку', to: '/workout' } };
const view = () =>
  html(
    <MemoryRouter>
      <TodayView />
    </MemoryRouter>,
  );

describe('TodayView', () => {
  it('start state: strip, card and button, no growth row', () => {
    mocked = { kind: 'ready', screen: { week, card: start, growth: null } };
    const markup = view();
    expect(markup.match(/<li/g)).toHaveLength(7);
    expect(markup).toContain('Начать тренировку');
    expect(markup).not.toContain('<a');
  });

  it('growth row links to the plan', () => {
    mocked = {
      kind: 'ready',
      screen: {
        week,
        card: start,
        growth: { caption: 'Сегодня тяжелее: жим штанги лёжа', value: '42,5 → 45 кг', to: '/plan' },
      },
    };
    const markup = view();
    expect(markup).toContain('href="/plan"');
    expect(markup).toContain('42,5 → 45 кг');
  });

  it('rest state has no button', () => {
    mocked = {
      kind: 'ready',
      screen: { week, card: { title: 'День отдыха', details: 'Тренировок в плане больше нет', action: null }, growth: null },
    };
    expect(view()).not.toContain('<button');
  });

  it('error: an alert and nothing else', () => {
    mocked = { kind: 'error' };
    const markup = view();
    expect(markup).toContain('role="alert"');
    expect(markup).toContain('Не удалось прочитать данные на телефоне.');
    expect(markup).not.toContain('День отдыха');
    expect(markup).not.toContain('<li');
  });

  it('loading renders nothing', () => {
    mocked = { kind: 'loading' };
    expect(view()).toBe('');
  });

  it('never shows the food texts', () => {
    mocked = { kind: 'ready', screen: { week, card: start, growth: null } };
    const markup = view();
    expect(markup).not.toContain('Курица с рисом');
    expect(markup).not.toContain('После зала');
  });
});
