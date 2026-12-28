import { describe, expect, it } from 'vitest';
import { cx } from '../cx';
import { formatClock, formatDecimal } from '../format';

describe('shared/libs', () => {
  it('writes decimals with a comma', () => {
    expect(formatDecimal(42.5)).toBe('42,5');
    expect(formatDecimal(45)).toBe('45');
    expect(formatDecimal(0.1 + 0.2)).toBe('0,3');
  });

  it('writes seconds as a clock and stops at zero', () => {
    expect(formatClock(90)).toBe('1:30');
    expect(formatClock(5)).toBe('0:05');
    expect(formatClock(-3)).toBe('0:00');
  });

  it('joins only real class names', () => {
    expect(cx('a', false, undefined, 'b')).toBe('a b');
  });
});
