/* tests for entities/model-gateway — error mapping and the sent request. */
import { describe, expect, it, vi } from 'vitest';
import { ACCESS_CODE_HEADER, CHECK_ROUTE } from '@shared/config/model-gateway';
import { checkAccessCode } from '../api';

const reply = (status: number, text: string) => vi.fn(async () => new Response(text, { status }));
const asFetch = (f: unknown) => f as typeof fetch;
const kind = async (f: typeof fetch) => {
  const r = await checkAccessCode('c', f);
  return r.ok ? 'ok' : r.kind;
};

describe('model-gateway client', () => {
  it('maps TypeError to network', async () => {
    expect(await kind(asFetch(vi.fn().mockRejectedValue(new TypeError('x'))))).toBe('network');
  });

  it('answers wrong_code for a code above U+00FF without calling fetch', async () => {
    const f = vi.fn();
    const r = await checkAccessCode('parolăЖ', asFetch(f));
    expect(r).toEqual({ ok: false, kind: 'wrong_code' });
    expect(f).not.toHaveBeenCalled();
  });

  it('maps abort to timeout', async () => {
    const e = new DOMException('aborted', 'AbortError');
    expect(await kind(asFetch(vi.fn().mockRejectedValue(e)))).toBe('timeout');
  });

  it('maps server error bodies to their kind', async () => {
    expect(await kind(asFetch(reply(401, '{"error":"wrong_code"}')))).toBe('wrong_code');
    expect(await kind(asFetch(reply(429, '{"error":"provider_limit"}')))).toBe('provider_limit');
    expect(await kind(asFetch(reply(500, '<html>')))).toBe('server');
  });

  it('accepts a good answer and rejects a bad one', async () => {
    expect(await kind(asFetch(reply(200, '{"ok":true}')))).toBe('ok');
    expect(await kind(asFetch(reply(200, '{"ok":false}')))).toBe('invalid_answer');
  });

  it('sends POST with the code header and body {}', async () => {
    const f = reply(200, '{"ok":true}');
    await checkAccessCode('secret', asFetch(f));
    const [path, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(path).toBe(CHECK_ROUTE);
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>)[ACCESS_CODE_HEADER]).toBe('secret');
    expect(init.body).toBe('{}');
  });
});
