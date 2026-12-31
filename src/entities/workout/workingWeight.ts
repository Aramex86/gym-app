/* entities/workout/workingWeight — pure working-weight selection for the
   workout entity (FSAA entities layer). Picks the modal completed-set weight;
   counted per weight, never by sorting or mutating the caller's array.
   Not for body-weight exercises: call it only when setWeightsKg is nonempty. */

/** Select the working weight as the most frequent completed-set weight.
 *  Ties choose the numerically lowest weight so an ambiguous session can
 *  never round the recommendation upward.
 *  Throws RangeError on an empty list — a silent 0 kg recommendation would
 *  hide a data bug, so callers must detect empty weighted inputs first.
 *  @param setWeightsKg completed set weights, order preserved, not mutated. */
export function getWorkingWeightKg(setWeightsKg: readonly number[]): number {
  if (setWeightsKg.length === 0) {
    throw new RangeError('At least one set weight is required');
  }

  const counts = new Map<number, number>();
  for (const weight of setWeightsKg) {
    counts.set(weight, (counts.get(weight) ?? 0) + 1);
  }

  let bestWeight = setWeightsKg[0];
  let bestCount = 0;
  for (const [weight, count] of counts) {
    // WHY: `>` alone would keep the first-seen winner on a tie; we need the
    // lowest of equally frequent weights, so replace when count is higher
    // OR equal with a smaller weight (plan Step 1, tie rule).
    if (count > bestCount || (count === bestCount && weight < bestWeight)) {
      bestWeight = weight;
      bestCount = count;
    }
  }

  return bestWeight;
}
