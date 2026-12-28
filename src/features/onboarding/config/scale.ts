/* features/onboarding/config/scale — geometry of Ruler and Drum. Pure functions. */

export const RULER_WIDTH = 480;
export const RULER_STEP = 12;

export interface RulerMark {
  value: number;
  x: number;
  major: boolean;
}

/** Marks around the current value, which always stands in the middle. Marks outside min..max are left out. */
export function rulerMarks(value: number, min: number, max: number): RulerMark[] {
  const reach = RULER_WIDTH / 2 / RULER_STEP;
  const marks: RulerMark[] = [];
  for (let v = Math.max(min, value - reach); v <= Math.min(max, value + reach); v += 1) {
    marks.push({ value: v, x: RULER_WIDTH / 2 + (v - value) * RULER_STEP, major: v % 5 === 0 });
  }
  return marks;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Five rows of the drum: two before, the value, two after. null = outside the range. */
export function drumRows(value: number, min: number, max: number): (number | null)[] {
  return [-2, -1, 0, 1, 2].map((offset) => {
    const v = value + offset;
    return v >= min && v <= max ? v : null;
  });
}
