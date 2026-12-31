/* entities/workout/__tests__/workingWeight — behavior tests for modal-weight
   selection (FSAA entities layer). Covers the plan Step 1 counting rule,
   tie-to-lower selection, input immutability, and the empty-list error. */

import { describe, expect, it } from 'vitest';

import { getWorkingWeightKg } from '../workingWeight';

describe('getWorkingWeightKg', () => {
  it('returns the most frequent set weight', () => {
    expect(getWorkingWeightKg([40, 45, 40, 35])).toBe(40);
  });

  it('resolves a two-way tie to the lower weight', () => {
    expect(getWorkingWeightKg([45, 40, 45, 40])).toBe(40);
  });

  it('resolves a three-way tie to the lowest weight', () => {
    expect(getWorkingWeightKg([45, 35, 40, 40, 35, 45])).toBe(35);
  });

  it('returns a single weight unchanged', () => {
    expect(getWorkingWeightKg([42.5])).toBe(42.5);
  });

  it('does not mutate the input array', () => {
    const input = [50, 35, 50];
    const snapshot = [...input];
    getWorkingWeightKg(input);
    expect(input).toEqual(snapshot);
  });

  it('throws RangeError with the plan message on an empty list', () => {
    expect(() => getWorkingWeightKg([])).toThrow(
      new RangeError('At least one set weight is required'),
    );
  });
});
