/** Layer: api tests. Step 7: gateway ask, check, retry once, time limit. */
import { describe, expect, it } from 'vitest';
import { s } from '../../src/shared/libs/schema/index.js';
import { createFakeProvider, type FakeStep } from '../_lib/fake-provider.js';
import { askModel, extractJson } from '../_lib/gateway.js';

const schema = s.object({ sum: s.number() });
const run = async (steps: FakeStep[], timeLimitMs?: number) => {
  const provider = createFakeProvider(steps);
  const r = await askModel({ provider, schema, system: 'S', user: 'U', timeLimitMs });
  return { r, provider };
};

describe('extractJson', () => {
  it('parses plain and fenced JSON, rejects the rest', () => {
    expect(extractJson(' {"a":1} ')).toEqual({ ok: true, value: { a: 1 } });
    expect(extractJson('```json\n{"a":1}\n```')).toEqual({ ok: true, value: { a: 1 } });
    expect(extractJson('```\n{"a":1}\n```')).toEqual({ ok: true, value: { a: 1 } });
    expect(extractJson('not json')).toEqual({ ok: false });
  });
});

describe('askModel', () => {
  it('returns a valid answer on try 1', async () => {
    const { r, provider } = await run(['{"sum":3}']);
    expect(r).toEqual({ ok: true, value: { sum: 3 }, attempts: 1 });
    expect(provider.calls).toBe(1);
  });

  it('accepts a fenced answer', async () => {
    const { r } = await run(['```json\n{"sum":3}\n```']);
    expect(r.ok).toBe(true);
  });

  it('fails with invalid_answer when both answers are invalid', async () => {
    const { r, provider } = await run(['not json', '{"sum":"x"}']);
    expect(r).toMatchObject({ ok: false, kind: 'invalid_answer', attempts: 2 });
    expect(r.ok === false && r.issue).toBeTruthy();
    expect(provider.calls).toBe(2);
  });

  it('leaves issue undefined when the last text was not JSON', async () => {
    const { r } = await run(['{"sum":"x"}', 'not json']);
    expect(r).toEqual({ ok: false, kind: 'invalid_answer', attempts: 2, issue: undefined });
  });

  it('succeeds on try 2', async () => {
    const { r } = await run(['not json', '{"sum":3}']);
    expect(r).toEqual({ ok: true, value: { sum: 3 }, attempts: 2 });
  });

  it('times out without retry', async () => {
    const { r, provider } = await run(['hang'], 20);
    expect(r).toMatchObject({ ok: false, kind: 'timeout' });
    expect(provider.calls).toBe(1);
  });

  it('returns provider_limit at once', async () => {
    const { r, provider } = await run([{ ok: false, kind: 'provider_limit' }]);
    expect(r).toMatchObject({ ok: false, kind: 'provider_limit', attempts: 1 });
    expect(provider.calls).toBe(1);
  });

  it('times out when try 2 hangs', async () => {
    const { r } = await run(['not json', 'hang'], 20);
    expect(r).toMatchObject({ ok: false, kind: 'timeout' });
  });
});
