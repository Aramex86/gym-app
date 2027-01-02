/** Layer: api tests. Step 8: model route helper. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { s } from '../../src/shared/libs/schema/index.js';
import { createFakeProvider } from '../_lib/fake-provider.js';
import { handleModelRoute, type ModelRouteDef, type RouteDeps } from '../_lib/model-route.js';
import { ANSWER_TEXT_MARK, TEST_CODE, TEST_KEY, USER_TEXT_MARK, WRONG_CODE_SAME_LENGTH } from './fixtures.js';

const demo: ModelRouteDef<{ n: number; pad?: string }, { sum: number }> = {
  route: 'demo',
  request: s.object({ n: s.number(), pad: s.optional(s.string()) }),
  answer: s.object({ sum: s.number() }),
  prompt: (req) => ({ system: 'S', user: `n=${req.n}` }),
  fakeAnswer: { sum: 1 },
};

function req(init: { code?: string | null; body?: string } = {}): Request {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  const code = init.code === undefined ? TEST_CODE : init.code;
  if (code !== null) headers['x-access-code'] = code;
  return new Request('http://localhost/api/demo', {
    method: 'POST',
    headers,
    body: init.body ?? '{"n":1}',
  });
}

const run = (request: Request, deps?: RouteDeps) => handleModelRoute(request, demo, deps);

beforeEach(() => {
  vi.stubEnv('APP_ACCESS_CODE', TEST_CODE);
  vi.stubEnv('LLM_API_KEY', 'k');
  vi.stubEnv('LLM_MODEL', 'm');
  vi.stubEnv('LLM_MODE', '');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('handleModelRoute', () => {
  it('rejects a missing code without calling the provider', async () => {
    const provider = createFakeProvider(['{"sum":1}']);
    const res = await run(req({ code: null }), { provider });
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'wrong_code' });
    expect(provider.calls).toBe(0);
  });

  it('rejects a wrong code without calling the provider', async () => {
    const provider = createFakeProvider(['{"sum":1}']);
    const res = await run(req({ code: WRONG_CODE_SAME_LENGTH }), { provider });
    expect(res.status).toBe(401);
    expect(provider.calls).toBe(0);
  });

  it('rejects a too large body without calling the provider', async () => {
    const provider = createFakeProvider(['{"sum":1}']);
    const base = '{"n":1,"pad":""}';
    const body = `{"n":1,"pad":"${'x'.repeat(65537 - base.length)}"}`;
    expect(new TextEncoder().encode(body).length).toBe(65537);
    const res = await run(req({ body }), { provider });
    expect(res.status).toBe(413);
    expect(provider.calls).toBe(0);
  });

  it('answers 502 invalid_answer after two bad answers', async () => {
    const provider = createFakeProvider(['not json', '{"sum":"x"}']);
    const res = await run(req(), { provider });
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: 'invalid_answer' });
    expect(provider.calls).toBe(2);
  });

  it('answers 504 timeout', async () => {
    const provider = createFakeProvider(['hang']);
    const res = await run(req(), { provider, timeLimitMs: 20 });
    expect(res.status).toBe(504);
    expect(await res.json()).toEqual({ error: 'timeout' });
  });

  it('answers 429 provider_limit', async () => {
    const provider = createFakeProvider([{ ok: false, kind: 'provider_limit' }]);
    const res = await run(req(), { provider });
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ error: 'provider_limit' });
  });

  it('answers the fixed answer in fake mode without network', async () => {
    vi.stubEnv('LLM_MODE', 'fake');
    vi.stubEnv('LLM_API_KEY', '');
    vi.stubEnv('LLM_MODEL', '');
    const spy = vi.fn();
    vi.stubGlobal('fetch', spy);
    const res = await run(req());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ sum: 1 });
    expect(spy).not.toHaveBeenCalled();
  });

  it('accepts fakeAnswer as a function in fake mode', async () => {
    vi.stubEnv('LLM_MODE', 'fake');
    vi.stubEnv('LLM_API_KEY', '');
    vi.stubEnv('LLM_MODEL', '');
    const res = await handleModelRoute(
      req({ body: '{"n":3}' }),
      { ...demo, fakeAnswer: (request) => ({ sum: request.n + 2 }) },
      {},
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ sum: 5 });
  });

  it('answers 500 server in live mode without a key', async () => {
    vi.stubEnv('LLM_API_KEY', '');
    const res = await run(req());
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'server' });
  });

  it('keeps key names of JSON bodies and answers out of logs', async () => {
    vi.stubEnv('LLM_API_KEY', TEST_KEY);
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) =>
      vi.spyOn(console, m).mockImplementation(() => {}),
    );
    const badAnswer = JSON.stringify({ sum: 1, [ANSWER_TEXT_MARK]: 0 });
    const provider = createFakeProvider([badAnswer, badAnswer]);
    await run(req(), { provider });
    await run(req({ body: JSON.stringify({ [USER_TEXT_MARK]: 1 }) }), { provider });
    const logged = JSON.stringify(spies.flatMap((spy) => spy.mock.calls));
    expect(logged).not.toBe('[]');
    expect(logged).not.toContain(ANSWER_TEXT_MARK);
    expect(logged).not.toContain(USER_TEXT_MARK);
  });

  it('keeps secrets and texts out of logs and responses', async () => {
    vi.stubEnv('LLM_API_KEY', TEST_KEY);
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) =>
      vi.spyOn(console, m).mockImplementation(() => {}),
    );
    const provider = createFakeProvider([ANSWER_TEXT_MARK, ANSWER_TEXT_MARK]);
    const res = await run(req({ body: JSON.stringify({ n: 1, pad: USER_TEXT_MARK }) }), { provider });
    const text = await res.text();
    expect(text).not.toContain(ANSWER_TEXT_MARK);
    const logged = JSON.stringify(spies.flatMap((spy) => spy.mock.calls));
    expect(logged).not.toBe('[]');
    for (const secret of [TEST_KEY, USER_TEXT_MARK, ANSWER_TEXT_MARK, TEST_CODE]) {
      expect(logged).not.toContain(secret);
    }
  });
});
