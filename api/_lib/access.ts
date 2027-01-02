/**
 * Layer: api/_lib (server only). Access code comparison.
 */

/**
 * Compares the given access code with the expected one in constant time.
 * @param given the header value, or null when absent.
 * @param expected the configured code.
 * @returns false for null/empty inputs. Do not use it for non-secret comparisons.
 */
export function codesMatch(given: string | null, expected: string): boolean {
  if (given === null || given === '' || expected === '') return false;
  const encoder = new TextEncoder();
  const a = encoder.encode(given);
  const b = encoder.encode(expected);
  const length = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < length; i++) {
    diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return diff === 0;
}
