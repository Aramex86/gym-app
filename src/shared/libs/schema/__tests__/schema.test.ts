/** Layer: shared/libs tests. Spec: plan step 2 checklist; one wrong thing per test. */
import { describe, expect, it } from 'vitest';
import { parse, s } from '../index.js';

const issue = (r: ReturnType<typeof parse>) => (r.ok ? null : r.issue);

describe('schema', () => {
  it('rejects a wrong type per primitive', () => {
    expect(issue(parse(s.string(), 1))).toEqual({ path: '$', expected: 'string' });
    expect(issue(parse(s.number(), '1'))).toEqual({ path: '$', expected: 'number' });
    expect(issue(parse(s.boolean(), 'true'))).toEqual({ path: '$', expected: 'boolean' });
    expect(parse(s.literal('a'), 'b').ok).toBe(false);
    expect(parse(s.array(s.string()), 'x').ok).toBe(false);
  });

  it('string min/max edges', () => {
    const sc = s.string({ min: 2, max: 3 });
    expect(parse(sc, 'ab').ok).toBe(true);
    expect(parse(sc, 'abc').ok).toBe(true);
    expect(issue(parse(sc, 'a'))?.expected).toBe('length >= 2');
    expect(issue(parse(sc, 'abcd'))?.expected).toBe('length <= 3');
  });

  it('number min/max edges, integer, NaN', () => {
    const sc = s.number({ min: 1, max: 5 });
    expect(parse(sc, 1).ok).toBe(true);
    expect(parse(sc, 5).ok).toBe(true);
    expect(parse(sc, 0).ok).toBe(false);
    expect(parse(sc, 6).ok).toBe(false);
    expect(issue(parse(s.number({ integer: true }), 1.5))?.expected).toBe('integer');
    expect(parse(s.number(), NaN).ok).toBe(false);
    expect(parse(s.number(), Infinity).ok).toBe(false);
  });

  it('array min/max edges', () => {
    const sc = s.array(s.number(), { min: 1, max: 2 });
    expect(parse(sc, [1]).ok).toBe(true);
    expect(parse(sc, []).ok).toBe(false);
    expect(parse(sc, [1, 2, 3]).ok).toBe(false);
  });

  it('enumOf rejects an unlisted word', () => {
    const sc = s.enumOf(['a', 'b']);
    expect(parse(sc, 'a').ok).toBe(true);
    expect(issue(parse(sc, 'c'))?.expected).toBe('one of a|b');
  });

  it('nullable accepts null', () => {
    expect(parse(s.nullable(s.string()), null).ok).toBe(true);
    expect(parse(s.nullable(s.string()), 1).ok).toBe(false);
  });

  it('object is strict', () => {
    const sc = s.object({ a: s.string() });
    expect(parse(sc, { a: 'x' }).ok).toBe(true);
    expect(issue(parse(sc, { a: 'x', b: 1 }))).toEqual({ path: '$.b', expected: 'no key' });
    expect(parse(sc, null).ok).toBe(false);
    expect(parse(sc, []).ok).toBe(false);
  });

  it('missing required key fails, missing optional key passes', () => {
    const sc = s.object({ a: s.string(), b: s.optional(s.number()) });
    expect(issue(parse(sc, {}))?.path).toBe('$.a');
    const r = parse(sc, { a: 'x' });
    expect(r).toEqual({ ok: true, value: { a: 'x' } });
  });

  it('reports a nested path', () => {
    const sc = s.object({ a: s.array(s.object({ b: s.string() })) });
    expect(issue(parse(sc, { a: [{ b: 'x' }, { b: 2 }] }))).toEqual({ path: '$.a[1].b', expected: 'string' });
  });

  it('issue never contains the received value', () => {
    const r = parse(s.string({ max: 3 }), 'SECRET');
    expect(JSON.stringify(issue(r))).not.toContain('SECRET');
  });
});
