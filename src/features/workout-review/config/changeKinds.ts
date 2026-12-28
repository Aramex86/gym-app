/* features/workout-review/config/changeKinds — kinds of a suggested change and the token that paints each. */
export const CHANGE_KINDS = {
  weight: 'var(--mint)',
  reps: 'var(--sky)',
  swap: 'var(--warn)',
} as const;

export type ChangeKind = keyof typeof CHANGE_KINDS;
