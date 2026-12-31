/* entities/plan/basis — the health answers a plan was built on (FSAA
   entities layer). A different stored draft makes the plan stale. */

import type { OnboardingDraft } from '@entities/profile';
import type { HealthBasis } from './types';

/** The 4 health answers of a draft, copied.
    @param draft a draft or any object with the 4 answers */
export function healthBasis(
  draft: Pick<OnboardingDraft, 'soreAreas' | 'doctorFlags' | 'doctorConfirmed' | 'healthDetails'>,
): HealthBasis {
  return {
    soreAreas: [...draft.soreAreas],
    doctorFlags: [...draft.doctorFlags],
    doctorConfirmed: draft.doctorConfirmed,
    healthDetails: draft.healthDetails,
  };
}

const sameSet = (a: readonly string[], b: readonly string[]): boolean => {
  const left = new Set(a);
  const right = new Set(b);
  return left.size === right.size && [...left].every((item) => right.has(item));
};

/** True when both hold the same answers: lists compared as sets, booleans and text exactly. */
export function sameHealth(a: HealthBasis, b: HealthBasis): boolean {
  return (
    sameSet(a.soreAreas, b.soreAreas) &&
    sameSet(a.doctorFlags, b.doctorFlags) &&
    a.doctorConfirmed === b.doctorConfirmed &&
    a.healthDetails === b.healthDetails
  );
}
