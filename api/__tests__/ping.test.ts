import { describe, expect, it } from 'vitest';
import handler from '../ping';

describe('api/ping', () => {
  it('answers 200 with { ok: true }', () => {
    let status = 0;
    let body: unknown;
    handler({ method: 'GET' }, {
      status(code: number) {
        status = code;
        return { json(value: unknown) { body = value; } };
      },
    });
    expect(status).toBe(200);
    expect(body).toEqual({ ok: true });
  });
});
