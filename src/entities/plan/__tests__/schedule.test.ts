/* tests for entities/plan/schedule — next training day and current week.
   2026-12-30 is a Wednesday. */
import { describe, expect, it } from 'vitest';
import { currentWeek, nextTrainingDate, planDayDate, usedDays } from '../schedule';

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d);

describe('schedule', () => {
  it('usedDays keeps week order and the first four', () => {
    expect(usedDays(['fri', 'mon', 'sun', 'wed', 'tue'])).toEqual(['mon', 'tue', 'wed', 'fri']);
  });

  it('nextTrainingDate is strictly after today', () => {
    expect(nextTrainingDate(['mon', 'wed', 'fri'], day(2026, 12, 30))).toBe('2027-01-01');
    expect(nextTrainingDate(['mon'], day(2027, 1, 3))).toBe('2027-01-04');
    expect(nextTrainingDate(['wed'], day(2026, 12, 30))).toBe('2027-01-06');
  });

  it('nextTrainingDate throws on an empty list', () => {
    expect(() => nextTrainingDate([], day(2026, 12, 30))).toThrow(RangeError);
  });

  it('currentWeek counts from the start and stops at 4', () => {
    expect(currentWeek('2027-01-01', day(2026, 12, 30))).toBe(1);
    expect(currentWeek('2027-01-01', day(2027, 1, 7))).toBe(1);
    expect(currentWeek('2027-01-01', day(2027, 1, 8))).toBe(2);
    expect(currentWeek('2027-01-01', day(2027, 1, 22))).toBe(4);
    expect(currentWeek('2027-01-01', day(2027, 3, 1))).toBe(4);
  });

  it('currentWeek throws on a bad key', () => {
    expect(() => currentWeek('bad', day(2026, 12, 30))).toThrow(RangeError);
  });

  it('planDayDate finds the week day inside the plan week', () => {
    expect(planDayDate('2027-01-05', 1, 'tue')).toBe('2027-01-05');
    expect(planDayDate('2027-01-05', 1, 'mon')).toBe('2027-01-11');
    expect(planDayDate('2027-01-05', 2, 'tue')).toBe('2027-01-12');
  });

  it('planDayDate throws on a bad key', () => {
    expect(() => planDayDate('bad', 1, 'mon')).toThrow(RangeError);
  });
});
