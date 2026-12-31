/* entities/workout/modelDecision — the pure guard of the workout entity
   (FSAA entities layer). Judges a model decision against the code decision
   as a partial order of caution: the model may stay at or move toward the
   more careful end, never act bolder than the code. No recommendation call,
   no model call, no storage, no clock; it guards the decision only, never
   the proposed kilograms. */

import type { Decision, WeightRuleResult } from './types';

/** Allowed model decisions for each non-pain code decision, written as an
 *  explicit allowlist rather than one numeric rank: a rank would wrongly
 *  forbid the cautious no-change/less-weight alternatives after pain. */
const ALLOWED_BY_CODE: Readonly<Record<Decision, readonly Decision[]>> = {
  'more-weight': ['more-weight', 'more-reps', 'no-change', 'less-weight', 'replacement'],
  'more-reps': ['more-reps', 'no-change', 'less-weight', 'replacement'],
  'no-change': ['no-change', 'less-weight', 'replacement'],
  'less-weight': ['less-weight', 'replacement'],
  replacement: ['replacement'],
};

/** Model decisions permitted after a pain code result, regardless of the
 *  normal matrix: replacement or any retreat, but never an increase. */
const PAIN_ALLOWED: readonly Decision[] = ['replacement', 'no-change', 'less-weight'];

/**
 * Return true when the model decision is the same as, or at least as
 * careful as, the code decision. A bolder decision is a plain false —
 * never an exception, so callers can log and discard it safely.
 * @param code the engine's decision result; rule === 1 marks pain.
 * @param modelDecision the decision the model proposes.
 */
export function isModelDecisionAllowed(
  code: WeightRuleResult,
  modelDecision: Decision,
): boolean {
  const allowed = code.rule === 1 ? PAIN_ALLOWED : ALLOWED_BY_CODE[code.decision];
  return allowed.includes(modelDecision);
}
