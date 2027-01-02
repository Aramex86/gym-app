// Layer: features/install tests — spec for barVisible (step 8).
import { describe, expect, it } from 'vitest';
import { barVisible } from '../model/barVisible';

describe('barVisible', () => {
  it.each([
    ['/', 'ready', true],
    ['/plan', 'failed', true],
    ['/workout', 'ready', false],
    ['/review/', 'ready', false],
    ['/workouts', 'ready', true],
    ['/', 'idle', false],
    ['/', 'updating', true],
  ] as const)('%s %s -> %s', (path, state, expected) => {
    expect(barVisible(path, state)).toBe(expected);
  });
});
