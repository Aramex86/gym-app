import { describe, expect, it } from 'vitest';
import { RULER_WIDTH, clamp, drumRows, rulerMarks } from '../config/scale';

describe('features/onboarding scale', () => {
  it('keeps the current value in the middle of the ruler', () => {
    const marks = rulerMarks(180, 140, 220);
    expect(marks.find((m) => m.value === 180)).toEqual({ value: 180, x: RULER_WIDTH / 2, major: true });
    expect(marks.filter((m) => m.major).every((m) => m.value % 5 === 0)).toBe(true);
  });

  it('draws no marks outside the range', () => {
    expect(rulerMarks(140, 140, 220)[0]!.value).toBe(140);
    expect(rulerMarks(220, 140, 220).at(-1)!.value).toBe(220);
  });

  it('leaves drum rows outside the range empty', () => {
    expect(drumRows(6, 0, 36)).toEqual([4, 5, 6, 7, 8]);
    expect(drumRows(0, 0, 36)).toEqual([null, null, 0, 1, 2]);
    expect(drumRows(36, 0, 36)).toEqual([34, 35, 36, null, null]);
  });

  it('clamps', () => {
    expect([clamp(-1, 0, 36), clamp(40, 0, 36), clamp(7, 0, 36)]).toEqual([0, 36, 7]);
  });
});
