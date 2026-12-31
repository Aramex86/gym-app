/* tests for features/plan/ui/DayCard — open and closed markup. */
import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { PlanDay } from '@entities/plan';
import { DayCard } from '../ui/DayCard';

const DAY: PlanDay = {
  weekDay: 'mon',
  title: 'Грудь и спина',
  exercises: [1, 2, 3, 4, 5].map((n) => ({
    exerciseId: `e${n}`,
    name: `Упражнение ${n}`,
    weightKg: 30,
    sets: 4,
    reps: 8,
    repRange: { min: 8, max: 12 },
  })),
};

describe('DayCard', () => {
  it('open: expanded, rows and badge shown', () => {
    const markup = html(<DayCard day={DAY} open onToggle={() => undefined} id="d0" />);
    expect(markup).toContain('aria-expanded="true"');
    expect(markup).toContain('Упражнение 1');
    expect(markup).toContain('Пн');
  });

  it('closed: collapsed, no rows, count shown', () => {
    const markup = html(<DayCard day={DAY} open={false} onToggle={() => undefined} id="d0" />);
    expect(markup).toContain('aria-expanded="false"');
    expect(markup).not.toContain('Упражнение 1');
    expect(markup).toContain('5 упражнений');
  });
});
