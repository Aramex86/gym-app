/** Layer: api tests. Covers api/_lib/http.ts (guardRequest). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { errorAnswerSchema, MAX_BODY_BYTES } from '../../src/shared/config/model-gateway.js';
import { parse, s } from '../../src/shared/libs/schema/index.js';
import { guardRequest } from '../_lib/http.js';
import { TEST_CODE, WRONG_CODE_SAME_LENGTH } from './fixtures.js';

const schema = s.object({ n: s.number(), pad: s.optional(s.string()) });

function bodyOfSize(size: number): string {
  const base = '{"n":1,"pad":""}';
  return `{"n":1,"pad":"${'x'.repeat(size - base.length)}"}`;
}

function req(init: { method?: string; code?: string | null; type?: string; body?: string } = {}): Request {
  const headers: Record<string, string> = { 'content-type': init.type ?? 'application/json' };
  const code = init.code === undefined ? TEST_CODE : init.code;
  if (code !== null) headers['x-access-code'] = code;
  const method = init.method ?? 'POST';
  return new Request('http://localhost/api/x', {
    method,
    headers,
    body: method === 'GET' ? undefined : (init.body ?? '{"n":1}'),
  });
}

async function expectError(res: Response, status: number, kind: string) {
  expect(res.status).toBe(status);
  const json = await res.json();
  expect(json).toEqual({ error: kind });
  expect(parse(errorAnswerSchema, json).ok).toBe(true);
}

describe('guardRequest', () => {
  beforeEach(() => {
    vi.stubEnv('APP_ACCESS_CODE', TEST_CODE);
    vi.stubEnv('LLM_MODE', 'fake');
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  async function run(request: Request) {
    return guardRequest(request, '/api/x', schema, { needsModel: false });
  }

  it('accepts a valid request', async () => {
    const r = await run(req());
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.body).toEqual({ n: 1 });
  });

  it('401 without the header', async () => {
    const r = await run(req({ code: null }));
    if (r.ok) throw new Error('expected failure');
    await expectError(r.response, 401, 'wrong_code');
  });

  it('401 with a same-length wrong code', async () => {
    const r = await run(req({ code: WRONG_CODE_SAME_LENGTH }));
    if (r.ok) throw new Error('expected failure');
    expect(r.response.status).toBe(401);
  });

  it('405 for GET with Allow: POST', async () => {
    const r = await run(req({ method: 'GET' }));
    if (r.ok) throw new Error('expected failure');
    expect(r.response.headers.get('Allow')).toBe('POST');
    await expectError(r.response, 405, 'bad_request');
  });

  it('415 for text/plain', async () => {
    const r = await run(req({ type: 'text/plain' }));
    if (r.ok) throw new Error('expected failure');
    await expectError(r.response, 415, 'bad_request');
  });

  it('accepts exactly the limit, rejects one byte more', async () => {
    const okBody = bodyOfSize(MAX_BODY_BYTES);
    expect(new TextEncoder().encode(okBody).length).toBe(65_536);
    expect((await run(req({ body: okBody }))).ok).toBe(true);
    const r = await run(req({ body: bodyOfSize(MAX_BODY_BYTES + 1) }));
    if (r.ok) throw new Error('expected failure');
    await expectError(r.response, 413, 'bad_request');
  });

  it('413 for a stream without content-length', async () => {
    const bytes = new TextEncoder().encode(bodyOfSize(MAX_BODY_BYTES + 1));
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes.slice(0, 40_000));
        controller.enqueue(bytes.slice(40_000));
        controller.close();
      },
    });
    const request = new Request('http://localhost/api/x', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-access-code': TEST_CODE },
      body: stream,
      duplex: 'half',
    } as RequestInit);
    const r = await run(request);
    if (r.ok) throw new Error('expected failure');
    await expectError(r.response, 413, 'bad_request');
  });

  it('400 for broken JSON', async () => {
    const r = await run(req({ body: '{' }));
    if (r.ok) throw new Error('expected failure');
    await expectError(r.response, 400, 'bad_request');
  });

  it('400 for a schema mismatch', async () => {
    const r = await run(req({ body: '{"n":"1"}' }));
    if (r.ok) throw new Error('expected failure');
    await expectError(r.response, 400, 'bad_request');
  });

  it('500 when APP_ACCESS_CODE is unset', async () => {
    vi.stubEnv('APP_ACCESS_CODE', '');
    const r = await run(req());
    if (r.ok) throw new Error('expected failure');
    await expectError(r.response, 500, 'server');
  });
});
