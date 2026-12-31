/* entities/profile — the version ladder of the profile record. One file per
   record, next to the record it migrates: a new record's migrations ship in
   the same commit as its type. */

import type { MigrationStep } from '@shared/libs/storage';

/** Version 0 was written before `doctorConfirmed` existed. An unknown
    confirmation must stay "not confirmed": docs/plan.md section 5 forbids a
    plan without it. */
export const PROFILE_MIGRATIONS: readonly MigrationStep[] = [
  { from: 0, to: 1, upgrade: (v) => ({ ...v, doctorConfirmed: v.doctorConfirmed === true }) },
  // Version 1 had no `healthDetails`; it starts empty (plan 06 step 1).
  {
    from: 1,
    to: 2,
    upgrade: (v) => ({ ...v, healthDetails: typeof v.healthDetails === 'string' ? v.healthDetails : '' }),
  },
];
