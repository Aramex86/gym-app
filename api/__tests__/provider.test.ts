/** Layer: api tests. Step 6: Ollama adapter and fake provider. */
import { describe, expect, it, vi } from 'vitest';
import { createFakeProvider } from '../_lib/fake-provider.js';
import { OLLAMA_CHAT_URL, createOllamaProvider } from '../_lib/provider.js';
import { ANSWER_TEXT_MARK, TEST_KEY } from './fixtures.js';

const call = () => ({ system: 'S', user: 'U', signal: new AbortController().signal });
const make = (f: unknown) =>
  createOllamaProvider({ apiKey: TEST_KEY, model: 'm', fetchImpl: f as typeof fetch });
const reply = (status: number, body: unknown) =>
  vi
    .fn()
    .mockResolvedValue(
      new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }),
    );

describe('ollama provider', () => {
  it('sends the documented request', async () => {
    const f = reply(200, { message: { content: 'hi' } });
    const signal = new AbortController().signal;
    const r = await make(f).complete({ system: 'S', user: 'U', signal });
    expect(r).toEqual({ ok: true, text: 'hi' });
    const [url, init] = f.mock.calls[0];
    expect(url).toBe(OLLAMA_CHAT_URL);
    expect(init.method).toBe('POST');
    expect(init.headers.Authorization).toBe(`Bearer ${TEST_KEY}`);
    expect(init.headers['content-type']).toBe('application/json');
    expect(init.signal).toBe(signal);
    const body = JSON.parse(init.body);
    expect(body).toEqual({
      model: 'm',
      stream: false,
      messages: [
        { role: 'system', content: 'S' },
        { role: 'user', content: 'U' },
      ],
    });
    expect('format' in body).toBe(false);
  });

  it('200 without content is server', async () => {
    expect(await make(reply(200, {})).complete(call())).toEqual({ ok: false, kind: 'server' });
  });

  it.each([
    [429, 'provider_limit'],
    [402, 'provider_limit'],
    [401, 'server'],
    [403, 'server'],
  ])('status %i -> %s', async (status, kind) => {
    expect(await make(reply(status, {})).complete(call())).toEqual({ ok: false, kind });
  });

  it('never returns the provider error text', async () => {
    const r = await make(reply(500, ANSWER_TEXT_MARK)).complete(call());
    expect(r).toEqual({ ok: false, kind: 'server' });
    expect(JSON.stringify(r)).not.toContain(ANSWER_TEXT_MARK);
  });

  it('abort is timeout, other rejection is server', async () => {
    const ac = new AbortController();
    ac.abort();
    const aborted = vi.fn().mockRejectedValue(new DOMException('x', 'AbortError'));
    expect(await make(aborted).complete({ system: '', user: '', signal: ac.signal })).toEqual({
      ok: false,
      kind: 'timeout',
    });
    const bad = vi.fn().mockRejectedValue(new TypeError('net'));
    expect(await make(bad).complete(call())).toEqual({ ok: false, kind: 'server' });
  });
});

describe('fake provider', () => {
  it('runs steps in order, repeats the last, counts calls', async () => {
    const p = createFakeProvider(['a', { ok: false, kind: 'server' }, 'z']);
    const out = [];
    for (let i = 0; i < 4; i++) out.push(await p.complete(call()));
    expect(out).toEqual([
      { ok: true, text: 'a' },
      { ok: false, kind: 'server' },
      { ok: true, text: 'z' },
      { ok: true, text: 'z' },
    ]);
    expect(p.calls).toBe(4);
  });

  it("'hang' resolves timeout after abort", async () => {
    const ac = new AbortController();
    const p = createFakeProvider(['hang']);
    const pending = p.complete({ system: '', user: '', signal: ac.signal });
    ac.abort();
    expect(await pending).toEqual({ ok: false, kind: 'timeout' });
  });
});
