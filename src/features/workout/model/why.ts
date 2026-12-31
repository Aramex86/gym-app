/* features/workout/model/why — the "why" line under the exercise name (FSAA features layer).
   Pure: reads the workouts it is given, no storage, no clock. */
import { getWorkingWeightKg, type StoredWorkout, type WorkoutExercise, type WorkoutSet } from '@entities/workout';
import { formatDecimal as fmt, plural } from '@shared/libs/format';

const FELT = ['шли очень легко', 'шли легко', 'шли нормально', 'шли тяжело', 'шли на пределе'] as const;

function repsWord(n: number): string {
  return plural(n, 'повтор', 'повтора', 'повторов');
}

/** Most frequent reps; a tie takes the lower value. */
function modalReps(sets: readonly WorkoutSet[]): number {
  const counts = new Map<number, number>();
  for (const s of sets) counts.set(s.reps, (counts.get(s.reps) ?? 0) + 1);
  let best = sets[0].reps;
  let bestCount = 0;
  for (const [reps, count] of counts) {
    if (count > bestCount || (count === bestCount && reps < best)) {
      best = reps;
      bestCount = count;
    }
  }
  return best;
}

/**
 * The line under the name: last weight, how it felt, today's planned weight.
 * @param exercise today's exercise; its plan weight/reps are "today"
 * @param current the workout being done; never used as "last"
 * @param history all stored workouts (any order, any state)
 * @returns the Russian line; not for rendering other exercises' history
 */
export function whyLine(
  exercise: WorkoutExercise,
  current: StoredWorkout,
  history: readonly StoredWorkout[],
): string {
  const id = exercise.exerciseId;
  const w = exercise.weightKg;
  const reps = exercise.reps;

  const last = history
    .filter((h) => h.id !== current.id && (h.state === 'finished' || h.state === 'reviewed'))
    .filter((h) => h.sets.some((s) => s.exerciseId === id) || h.exercises.some((e) => e.exerciseId === id && e.pain))
    .sort((a, b) => (a.date === b.date ? (a.id < b.id ? 1 : -1) : a.date < b.date ? 1 : -1))[0];

  const firstTime =
    w === null
      ? `Первый раз: ${reps} ${repsWord(reps)} со своим весом`
      : `Первый раз: ${fmt(w)} кг, это стартовый вес`;
  if (!last) return firstTime;

  const sets = last.sets.filter((s) => s.exerciseId === id);
  const pain = sets.some((s) => s.pain) || last.exercises.some((e) => e.exerciseId === id && e.pain);
  if (pain) {
    return w === null
      ? `В прошлый раз болело, сегодня ${reps} без прибавки`
      : `В прошлый раз болело, сегодня ${fmt(w)} без прибавки`;
  }
  if (sets.length === 0) return firstTime;

  const avg = sets.reduce((sum, s) => sum + s.rating, 0) / sets.length;
  const felt = FELT[Math.min(5, Math.max(1, Math.round(avg))) - 1];

  const weights = sets.map((s) => s.weightKg);
  if (w !== null && weights.every((x): x is number => x !== null)) {
    const lastW = getWorkingWeightKg(weights);
    if (lastW !== w) return `В прошлый раз ${fmt(lastW)} кг ${felt}, сегодня ${fmt(w)}`;
    const lastReps = modalReps(sets.filter((s) => s.weightKg === lastW));
    return reps > lastReps
      ? `В прошлый раз ${fmt(w)} кг ${felt}, сегодня ${fmt(w)} на ${reps} раз`
      : `В прошлый раз ${fmt(w)} кг ${felt}, сегодня снова ${fmt(w)}`;
  }
  if (w === null && weights.every((x) => x === null)) {
    const lastReps = modalReps(sets);
    return `В прошлый раз ${lastReps} ${repsWord(lastReps)} ${felt}, сегодня ${reps}`;
  }
  return firstTime;
}
