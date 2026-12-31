/* entities/workout/__tests__/modelDecision — full allow-matrix coverage of
   the model decision guard (FSAA entities layer). Exercises every cell of
   the non-pain matrix, all five model decisions against a pain result, and
   direct negatives whose only changed field is the model decision. */

import { describe, expect, it } from 'vitest';

import { isModelDecisionAllowed } from '../modelDecision';
import type { Decision, WeightRuleResult } from '../types';

const ALL_DECISIONS: readonly Decision[] = [
  'more-weight',
  'more-reps',
  'no-change',
  'less-weight',
  'replacement',
];

/** One code-result factory for the whole file: only the fields named by a
 *  test change, so a rejected cell cannot be excused by an unrelated field. */
function makeCode(overrides: Partial<WeightRuleResult>): WeightRuleResult {
  return {
    decision: 'no-change',
    weightKg: 45,
    reps: 8,
    rule: 4,
    ...overrides,
  };
}

/** Expected allowlist per non-pain code decision (plan Step 4 matrix). */
const EXPECTED_ALLOWED: Readonly<Record<Decision, readonly Decision[]>> = {
  'more-weight': ALL_DECISIONS,
  'more-reps': ['more-reps', 'no-change', 'less-weight', 'replacement'],
  'no-change': ['no-change', 'less-weight', 'replacement'],
  'less-weight': ['less-weight', 'replacement'],
  replacement: ['replacement'],
};

// WHY: rule 3 on every row keeps the replacement row outside the pain
// override (rule 1), so this loop really exercises the non-pain matrix.
const NON_PAIN_RULE = 3;

describe('non-pain allow matrix', () => {
  for (const codeDecision of ALL_DECISIONS) {
    it(`code ${codeDecision} allows exactly its matrix row`, () => {
      const code = makeCode({ decision: codeDecision, rule: NON_PAIN_RULE });
      for (const modelDecision of ALL_DECISIONS) {
        const allowed = EXPECTED_ALLOWED[codeDecision].includes(modelDecision);
        expect(isModelDecisionAllowed(code, modelDecision)).toBe(allowed);
      }
    });
  }

  it('code no-change rejects both increases (direct negatives)', () => {
    expect(isModelDecisionAllowed(makeCode({ rule: NON_PAIN_RULE }), 'more-weight')).toBe(false);
    expect(isModelDecisionAllowed(makeCode({ rule: NON_PAIN_RULE }), 'more-reps')).toBe(false);
  });

  it('code more-reps rejects more-weight (direct negative)', () => {
    const code = makeCode({ decision: 'more-reps', rule: NON_PAIN_RULE });
    expect(isModelDecisionAllowed(code, 'more-weight')).toBe(false);
  });

  it('code less-weight rejects no-change (direct negative)', () => {
    const code = makeCode({ decision: 'less-weight', rule: NON_PAIN_RULE });
    expect(isModelDecisionAllowed(code, 'no-change')).toBe(false);
  });
});

describe('pain override', () => {
  it('all five model decisions against a plain pain result', () => {
    const code = makeCode({ decision: 'replacement', rule: 1, weightKg: 45 });
    expect(isModelDecisionAllowed(code, 'replacement')).toBe(true);
    expect(isModelDecisionAllowed(code, 'no-change')).toBe(true);
    expect(isModelDecisionAllowed(code, 'less-weight')).toBe(true);
    expect(isModelDecisionAllowed(code, 'more-weight')).toBe(false);
    expect(isModelDecisionAllowed(code, 'more-reps')).toBe(false);
  });

  it('pain blocks more-weight even when the code decision is more-weight', () => {
    const code = makeCode({ decision: 'more-weight', rule: 1 });
    expect(isModelDecisionAllowed(code, 'more-weight')).toBe(false);
  });

  it('pain blocks more-reps even when the code decision is replacement', () => {
    const code = makeCode({ decision: 'replacement', rule: 1 });
    expect(isModelDecisionAllowed(code, 'more-reps')).toBe(false);
  });
});
