import { describe, expect, it } from 'vitest';
import { cx } from '../cx';
import { formatClock, formatDecimal, plural } from '../format';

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

  it('picks the Russian plural form', () => {
    const word = (n: number) => `${n} ${plural(n, 'минута', 'минуты', 'минут')}`;
    expect(word(1)).toBe('1 минута');
    expect(word(2)).toBe('2 минуты');
    expect(word(5)).toBe('5 минут');
    expect(word(11)).toBe('11 минут');
    expect(word(21)).toBe('21 минута');
    expect(word(22)).toBe('22 минуты');
    expect(word(112)).toBe('112 минут');
  });

  it('joins only real class names', () => {
    expect(cx('a', false, undefined, 'b')).toBe('a b');
  });
});
