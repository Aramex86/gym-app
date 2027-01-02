/** Layer: api tests. Step 9: POST /api/check. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkAnswerSchema } from '../../src/shared/config/model-gateway.js';
import { parse } from '../../src/shared/libs/schema/index.js';
import { handleCheck } from '../check.js';
import { TEST_CODE, WRONG_CODE_SAME_LENGTH } from './fixtures.js';

let fetchSpy: ReturnType<typeof vi.fn>;

function req(code: string | null, body = '{}'): Request {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (code !== null) headers['x-access-code'] = code;
  return new Request('http://localhost/api/check', { method: 'POST', headers, body });
}

beforeEach(() => {
  fetchSpy = vi.fn();
  vi.stubGlobal('fetch', fetchSpy);
  vi.stubEnv('APP_ACCESS_CODE', TEST_CODE);
  vi.stubEnv('LLM_MODE', 'fake');
  vi.stubEnv('LLM_API_KEY', '');
  vi.stubEnv('LLM_MODEL', '');
});

afterEach(() => {
  expect(fetchSpy).not.toHaveBeenCalled();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('api/check', () => {
  it('no code -> 401 wrong_code', async () => {
    const res = await handleCheck(req(null));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'wrong_code' });
  });

  it('wrong code -> 401', async () => {
    expect((await handleCheck(req(WRONG_CODE_SAME_LENGTH))).status).toBe(401);
  });

  it('right code -> 200 { ok: true } that matches checkAnswerSchema', async () => {
    const res = await handleCheck(req(TEST_CODE));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toEqual({ ok: true });
    expect(parse(checkAnswerSchema, json).ok).toBe(true);
  });

  it('65,537-byte body -> 413', async () => {
    const res = await handleCheck(req(TEST_CODE, 'x'.repeat(65_537)));
    expect(res.status).toBe(413);
  });

  it('live mode without LLM_API_KEY -> 200', async () => {
    vi.stubEnv('LLM_MODE', 'live');
    expect((await handleCheck(req(TEST_CODE))).status).toBe(200);
  });

  it('APP_ACCESS_CODE unset -> 500 server', async () => {
    vi.stubEnv('APP_ACCESS_CODE', '');
    const res = await handleCheck(req(TEST_CODE));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'server' });
  });
});
