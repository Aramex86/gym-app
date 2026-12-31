/* features/today/model/today — pure rules of the Today screen (FSAA features layer): week strip,
   card texts, next training day, growth row. No storage, no clock: the date is an argument.
   Dates are local 'YYYY-MM-DD' keys; days are added with new Date(y, m, d + n) (DST safe). */
import { localDateKey } from '@entities/body-weight';
import { EXERCISES } from '@entities/exercise';
import type { PlanDay, StoredPlan } from '@entities/plan';
import type { StoredWorkout } from '@entities/workout';
import { getWorkingWeightKg } from '@entities/workout';
import { formatDecimal } from '@shared/libs/format';
import {
  CONTINUE_WORKOUT,
  EQUIPMENT_STEP_LINK,
  MONTH_GENITIVE,
  PLAN_LINK,
  SESSION_TIME,
  START_WORKOUT,
  TODAY_COPY,
  WEEKDAY_LONG,
  WEEKDAY_SHORT,
  WORKOUT_LINK,
} from '../config/copy';

export interface WeekStripDay {
  key: string;
  label: string;
  day: number;
  workout: boolean;
  today: boolean;
}
export interface TodayAction {
  label: string;
  to: string;
}
export interface TodayCard {
  title: string;
  details: string;
  action: TodayAction | null;
}
export interface TodayGrowth {
  caption: string;
  value: string;
  to: string;
}
export interface TodayScreen {
  week: WeekStripDay[];
  card: TodayCard;
  growth: TodayGrowth | null;
}

type ReadyPlan = StoredPlan & { status: 'ready' };
const WEEK_DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
const KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const PLAN_DAYS = 28;

function parseKey(key: string): Date {
  const match = KEY_PATTERN.exec(key);
  if (match === null) throw new RangeError(`expected YYYY-MM-DD, got "${key}"`);
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function addDays(date: Date, n: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
}

/** Minutes of a session as text: 60 -> "около часа"; unknown values -> "около N минут". */
export function sessionTime(minutes: number): string {
  return SESSION_TIME[minutes] ?? `около ${minutes} минут`;
}

function plural(n: number, one: string, few: string, many: string): string {
  const last = n % 10;
  const tail = n % 100;
  if (last === 1 && tail !== 11) return one;
  if (last >= 2 && last <= 4 && (tail < 12 || tail > 14)) return few;
  return many;
}

/** "1 упражнение", "4 упражнения", "5 упражнений". */
export function exerciseCount(n: number): string {
  return `${n} ${plural(n, 'упражнение', 'упражнения', 'упражнений')}`;
}

/** The word after a reps number: 1 "повтор", 2-4 "повтора", else and 11-14 "повторов". */
export function repsWord(n: number): string {
  return plural(n, 'повтор', 'повтора', 'повторов');
}

/** '2026-12-30' -> "среда, 30 декабря". Throws RangeError on a bad key. */
export function longDate(key: string): string {
  const date = parseKey(key);
  return `${WEEKDAY_LONG[(date.getDay() + 6) % 7]}, ${date.getDate()} ${MONTH_GENITIVE[date.getMonth()]}`;
}

/** Training dates of a ready plan: start + 0..27 days whose week day is a plan day, ascending. */
export function trainingDates(plan: ReadyPlan): { key: string; day: PlanDay; week: number }[] {
  const start = parseKey(plan.startDate);
  const result: { key: string; day: PlanDay; week: number }[] = [];
  for (let i = 0; i < PLAN_DAYS; i += 1) {
    const date = addDays(start, i);
    const week = Math.floor(i / 7) + 1;
    const weekDay = WEEK_DAYS[date.getDay()];
    const day = plan.weeks[week - 1]?.days.find((d) => d.weekDay === weekDay);
    if (day) result.push({ key: localDateKey(date), day, week });
  }
  return result;
}

/** Monday..Sunday of the week that holds `today`; `workout` marks plan training dates. */
export function weekStrip(today: Date, plan: StoredPlan | null): WeekStripDay[] {
  const dots = new Set(plan?.status === 'ready' ? trainingDates(plan).map((t) => t.key) : []);
  const todayKey = localDateKey(today);
  const monday = addDays(today, -((today.getDay() + 6) % 7));
  return WEEKDAY_SHORT.map((label, i) => {
    const date = addDays(monday, i);
    const key = localDateKey(date);
    return { key, label, day: date.getDate(), workout: dots.has(key), today: key === todayKey };
  });
}

const newestFirst = (a: StoredWorkout, b: StoredWorkout): number =>
  b.date.localeCompare(a.date) || b.id.localeCompare(a.id);

function mostFrequentReps(reps: readonly number[]): number {
  const counts = new Map<number, number>();
  for (const r of reps) counts.set(r, (counts.get(r) ?? 0) + 1);
  let best = reps[0];
  let bestCount = 0;
  for (const [value, count] of counts) {
    if (count > bestCount || (count === bestCount && value < best)) {
      best = value;
      bestCount = count;
    }
  }
  return best;
}

const lowerFirst = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);

/** The first exercise of `day` (in order) with more weight or reps than the last finished
    workout before `todayKey`; null when none. */
export function findGrowth(
  day: PlanDay,
  workouts: readonly StoredWorkout[],
  todayKey: string,
): TodayGrowth | null {
  const done = workouts
    .filter((w) => (w.state === 'finished' || w.state === 'reviewed') && w.date < todayKey)
    .sort(newestFirst);
  for (const exercise of day.exercises) {
    const last = done.find((w) => w.sets.some((s) => s.exerciseId === exercise.exerciseId));
    if (!last) continue;
    const sets = last.sets.filter((s) => s.exerciseId === exercise.exerciseId);
    const weights = sets.map((s) => s.weightKg);
    const numeric = weights.filter((w): w is number => w !== null);
    let value: string | null = null;
    let compared = sets;
    if (exercise.weightKg !== null && numeric.length === weights.length) {
      const w = getWorkingWeightKg(numeric);
      if (exercise.weightKg < w) continue;
      if (exercise.weightKg > w) value = `${formatDecimal(w)} → ${formatDecimal(exercise.weightKg)} кг`;
      else compared = sets.filter((s) => s.weightKg === w);
    } else if (!(exercise.weightKg === null && numeric.length === 0)) {
      continue;
    }
    if (value === null) {
      const lastReps = mostFrequentReps(compared.map((s) => s.reps));
      if (exercise.reps > lastReps) value = `${lastReps} → ${exercise.reps} ${repsWord(exercise.reps)}`;
    }
    if (value !== null) {
      const name = EXERCISES.find((e) => e.id === exercise.exerciseId)?.name ?? exercise.name;
      return { caption: TODAY_COPY.growthCaption(lowerFirst(name)), value, to: PLAN_LINK };
    }
  }
  return null;
}

/** Everything the Today screen shows, for one moment. First matching state wins (plan 08
    assumption 2). Throws RangeError on an invalid plan start date. */
export function buildToday(input: {
  plan: StoredPlan;
  minutes: number;
  workouts: readonly StoredWorkout[];
  today: Date;
}): TodayScreen {
  const { plan, minutes, workouts, today } = input;
  const week = weekStrip(today, plan);
  if (plan.status === 'not-enough') {
    const action = { label: TODAY_COPY.shortButton, to: EQUIPMENT_STEP_LINK };
    return {
      week,
      card: { title: TODAY_COPY.shortTitle, details: TODAY_COPY.shortText, action },
      growth: null,
    };
  }
  const todayKey = localDateKey(today);
  const dates = trainingDates(plan);
  const startKey = localDateKey(parseKey(plan.startDate));
  const endKey = localDateKey(addDays(parseKey(plan.startDate), PLAN_DAYS));
  const upcoming = dates.find((t) => t.key > todayKey);
  const nextLine = upcoming
    ? TODAY_COPY.next(upcoming.day.title, longDate(upcoming.key))
    : TODAY_COPY.noneLeft;
  const rest = (title: string): TodayScreen => ({
    week,
    card: { title, details: nextLine, action: null },
    growth: null,
  });

  const active = workouts.filter((w) => w.state === 'active').sort(newestFirst)[0];
  if (active) {
    const planDay = active.planDay;
    const current =
      plan.version === planDay.planVersion
        ? plan.weeks[planDay.week - 1]?.days.find((d) => d.weekDay === planDay.weekDay)
        : undefined;
    return {
      week,
      card: {
        title: planDay.title,
        details: `${exerciseCount(planDay.exerciseIds.length)}, ${sessionTime(minutes)}`,
        action: { label: CONTINUE_WORKOUT, to: WORKOUT_LINK },
      },
      growth: current ? findGrowth(current, workouts, todayKey) : null,
    };
  }
  if (todayKey >= endKey) {
    return {
      week,
      card: {
        title: TODAY_COPY.overTitle,
        details: TODAY_COPY.overText,
        action: { label: TODAY_COPY.overButton, to: PLAN_LINK },
      },
      growth: null,
    };
  }
  if (todayKey < startKey) return rest(TODAY_COPY.restTitle);
  if (workouts.some((w) => w.date === todayKey && (w.state === 'finished' || w.state === 'reviewed'))) {
    return rest(TODAY_COPY.doneTitle);
  }
  const todays = dates.find((t) => t.key === todayKey);
  if (todays) {
    return {
      week,
      card: {
        title: todays.day.title,
        details: `${exerciseCount(todays.day.exercises.length)}, ${sessionTime(minutes)}`,
        action: { label: START_WORKOUT, to: WORKOUT_LINK },
      },
      growth: findGrowth(todays.day, workouts, todayKey),
    };
  }
  return rest(TODAY_COPY.restTitle);
}
