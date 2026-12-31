/* tests for features/today/ui WeekDayCell and WeekStrip — static markup. */
import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { WeekStripDay } from '../model/today';
import { WeekDayCell } from '../ui/WeekDayCell';
import { WeekStrip } from '../ui/WeekStrip';

const LABELS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const days: WeekStripDay[] = LABELS.map((label, i) => ({
  key: `2027-01-${11 + i}`,
  label,
  day: 11 + i,
  workout: i === 0,
  today: i === 1,
}));

describe('WeekDayCell', () => {
  it('today is marked and not pressable', () => {
    const markup = html(<ol><WeekDayCell label="Вт" day={12} workout={false} today /></ol>);
    expect(markup).toContain('aria-current="date"');
    expect(markup).not.toContain('<button');
  });

  it('a plain cell has no dot', () => {
    expect(html(<ol><WeekDayCell label="Вт" day={12} workout={false} today={false} /></ol>)).not.toContain('aria-hidden');
  });

  it('a workout cell has the dot', () => {
    expect(html(<ol><WeekDayCell label="Пн" day={11} workout today={false} /></ol>)).toContain('aria-hidden="true"');
  });
});

describe('WeekStrip', () => {
  it('shows 7 cells Пн..Вс and one current day', () => {
    const markup = html(<WeekStrip days={days} />);
    expect(markup.match(/<li/g)).toHaveLength(7);
    expect(markup.match(/aria-current="date"/g)).toHaveLength(1);
    const found = LABELS.map((label) => markup.indexOf(`>${label}<`));
    expect([...found].sort((a, b) => a - b)).toEqual(found);
    expect(found.every((i) => i >= 0)).toBe(true);
  });
});
