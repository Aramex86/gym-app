/** Layer: api tests. Covers api/_lib/access.ts (codesMatch). */
import { describe, expect, it } from 'vitest';
import { codesMatch } from '../_lib/access.js';
import { TEST_CODE, WRONG_CODE_SAME_LENGTH } from './fixtures.js';

describe('codesMatch', () => {
  it('accepts the same code', () => expect(codesMatch(TEST_CODE, TEST_CODE)).toBe(true));
  it('rejects same-length wrong code', () =>
    expect(codesMatch(WRONG_CODE_SAME_LENGTH, TEST_CODE)).toBe(false));
  it('rejects a longer code', () => expect(codesMatch(TEST_CODE + 'x', TEST_CODE)).toBe(false));
  it('rejects a prefix', () => expect(codesMatch(TEST_CODE.slice(0, 5), TEST_CODE)).toBe(false));
  it('rejects null', () => expect(codesMatch(null, TEST_CODE)).toBe(false));
  it('rejects empty vs empty', () => expect(codesMatch('', '')).toBe(false));
});
