/* tests for entities/plan/basis — when two health answers count as the same. */
import { describe, expect, it } from 'vitest';
import { healthBasis, sameHealth } from '../basis';
import type { HealthBasis } from '../types';

const base: HealthBasis = {
  soreAreas: ['knees', 'back'],
  doctorFlags: ['heart'],
  doctorConfirmed: true,
  healthDetails: 'a',
};

describe('basis', () => {
  it('same answers in another list order are the same', () => {
    expect(sameHealth(base, { ...base, soreAreas: ['back', 'knees'] })).toBe(true);
  });
  it('one more sore area differs', () => {
    expect(sameHealth(base, { ...base, soreAreas: ['back', 'knees', 'neck'] })).toBe(false);
  });
  it('different details differ', () => {
    expect(sameHealth(base, { ...base, healthDetails: 'b' })).toBe(false);
  });
  it('different confirmation differs', () => {
    expect(sameHealth(base, { ...base, doctorConfirmed: false })).toBe(false);
  });
  it('healthBasis copies the four answers', () => {
    const copy = healthBasis({ ...base, soreAreas: ['back'] } as never);
    expect(copy).toEqual({ ...base, soreAreas: ['back'] });
  });
});
