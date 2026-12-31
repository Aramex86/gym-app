/* entities/plan/schedule — dates of a plan (FSAA entities layer). Pure; all
   dates are local 'YYYY-MM-DD' keys. */

import { localDateKey } from '@entities/body-weight';
import type { WeekDay } from '@entities/profile';
import type { PlanWeekNumber } from './types';

const WEEK_ORDER: readonly WeekDay[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
/** JS getDay(): 0 = Sunday. */
const JS_DAY: Record<WeekDay, number> = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
const KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 86_400_000;

function parseKey(key: string): Date {
  const match = KEY_PATTERN.exec(key);
  if (match === null) throw new RangeError(`expected YYYY-MM-DD, got "${key}"`);
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

/** Chosen days in week order, at most 4 (the first four).
    @param days chosen training days, any order */
export function usedDays(days: readonly WeekDay[]): WeekDay[] {
  return WEEK_ORDER.filter((day) => days.includes(day)).slice(0, 4);
}

/** First used day strictly after `today` (offset 1..7), as a local date key.
    Throws RangeError on an empty list.
    @param days chosen training days
    @param today the day of the press */
export function nextTrainingDate(days: readonly WeekDay[], today: Date): string {
  const used = usedDays(days);
  if (used.length === 0) throw new RangeError('nextTrainingDate needs at least one day');
  const wanted = new Set(used.map((day) => JS_DAY[day]));
  for (let offset = 1; offset <= 7; offset += 1) {
    const candidate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
    if (wanted.has(candidate.getDay())) return localDateKey(candidate);
  }
  throw new RangeError('unreachable: a week always contains a used day');
}

/** 1 before the start, else floor(days since start / 7) + 1, never above 4.
    Throws RangeError on a bad key.
    @param startDate plan start key
    @param today the current moment */
export function currentWeek(startDate: string, today: Date): PlanWeekNumber {
  const start = parseKey(startDate);
  const now = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  // WHY: round, not floor - a DST change makes a day 23 or 25 hours.
  const since = Math.round((now.getTime() - start.getTime()) / DAY_MS);
  if (since < 0) return 1;
  return Math.min(Math.floor(since / 7) + 1, 4) as PlanWeekNumber;
}

/** Local date key of the plan day (week 1..4, weekDay) of a plan starting on startDate:
    the one date in [start + (week-1)*7, start + week*7) whose week day is weekDay.
    Throws RangeError on a bad key.
    @param startDate plan start key
    @param week plan week, 1..4
    @param weekDay the training day within that week */
export function planDayDate(startDate: string, week: number, weekDay: WeekDay): string {
  const start = parseKey(startDate);
  const from = (week - 1) * 7;
  for (let offset = from; offset < from + 7; offset += 1) {
    // WHY: plan step 2 - new Date(y, m, d + n) is DST safe, unlike adding 24h.
    const candidate = new Date(start.getFullYear(), start.getMonth(), start.getDate() + offset);
    if (candidate.getDay() === JS_DAY[weekDay]) return localDateKey(candidate);
  }
  throw new RangeError('unreachable: a week always contains every week day');
}
