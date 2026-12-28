import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CHART, chartScale, niceTicks } from '../config/chartScale';
import { ProgressChart } from '../index';

const points = [37.5, 45, 50].map((value, i) => ({ label: String(i + 1), value }));

describe('features/progress', () => {
  it('makes round ticks that cover the data', () => {
    for (const [min, max] of [[37.5, 50], [0, 13.4], [81, 82], [50, 50], [0, 0], [0, 12500]] as const) {
      const ticks = niceTicks(min, max);
      expect(ticks[0]!).toBeLessThanOrEqual(min);
      expect(ticks.at(-1)!).toBeGreaterThanOrEqual(max);
      expect(ticks.length).toBeGreaterThanOrEqual(2);
      expect(ticks.length).toBeLessThanOrEqual(6);
    }
  });

  it('bars start at zero, all points stay inside the plot', () => {
    expect(chartScale(points, true).ticks[0]).toBe(0);
    const { y } = chartScale(points, false);
    for (const p of points) {
      expect(y(p.value)).toBeGreaterThanOrEqual(CHART.top);
      expect(y(p.value)).toBeLessThanOrEqual(CHART.bottom);
    }
  });

  it('shows the last value first, and a sentence when there is no data', () => {
    expect(html(<ProgressChart title="Жим" unit="кг" pointName="Неделя" points={points} />)).toContain('Неделя 3');
    expect(html(<ProgressChart title="Жим" unit="кг" pointName="Неделя" points={points.slice(0, 1)} />)).toContain('хотя бы две записи');
  });
});
