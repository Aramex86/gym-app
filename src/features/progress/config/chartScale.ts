/* features/progress/config/chartScale — geometry of ProgressChart. Pure functions. */

export interface ChartPoint {
  /** Short axis label, for example the week number. */
  label: string;
  value: number;
}

export const CHART = { width: 318, height: 205, left: 54, right: 299, top: 16, bottom: 180 } as const;

/** Round axis marks that cover min..max: 3 to 6 of them. */
export function niceTicks(min: number, max: number): number[] {
  const span = max - min || Math.abs(max) || 1;
  const power = 10 ** Math.floor(Math.log10(span / 3));
  const step = [1, 2, 5, 10].map((n) => n * power).find((s) => span / s <= 4) ?? 10 * power;
  const first = Math.floor(min / step + 1e-9);
  const last = Math.max(first + 1, Math.ceil(max / step - 1e-9));
  return Array.from({ length: last - first + 1 }, (_, i) => Number(((first + i) * step).toFixed(6)));
}

export interface ChartScale {
  ticks: number[];
  x: (index: number) => number;
  y: (value: number) => number;
}

/** Bars always start at zero; a line may start higher. */
export function chartScale(points: readonly ChartPoint[], fromZero: boolean): ChartScale {
  const values = points.map((p) => p.value);
  const ticks = niceTicks(fromZero ? 0 : Math.min(...values), Math.max(...values));
  const low = ticks[0]!;
  const high = ticks[ticks.length - 1]!;
  return {
    ticks,
    x: (index) => CHART.left + (index * (CHART.right - CHART.left)) / Math.max(1, points.length - 1),
    y: (value) => CHART.bottom - ((value - low) / (high - low)) * (CHART.bottom - CHART.top),
  };
}
