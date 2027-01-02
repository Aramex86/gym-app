/* tests for entities/model-gateway — error mapping and the sent request. */
import { describe, expect, it, vi } from 'vitest';
import { ACCESS_CODE_HEADER, CHECK_ROUTE } from '@shared/config/model-gateway';
import { PLAN_ROUTE, type PlanAnswer, type PlanRequest } from '@shared/config/plan-route';
import { checkAccessCode, requestPlan } from '../api';

const reply = (status: number, text: string) => vi.fn(async () => new Response(text, { status }));
const asFetch = (f: unknown) => f as typeof fetch;
const kind = async (f: typeof fetch) => {
  const r = await checkAccessCode('c', f);
  return r.ok ? 'ok' : r.kind;
};
const planKind = async (f: typeof fetch, signal?: AbortSignal) => {
  const r = await requestPlan(validPlanRequest, 'c', f, signal);
  return r.ok ? 'ok' : r.kind;
};

const validPlanRequest: PlanRequest = {
  goal: 'build strength',
  heightCm: 180,
  weightKg: 78,
  age: 29,
  experience: 'intermediate',
  breakMonths: 2,
  days: ['mon', 'wed', 'fri'],
  minutes: 60,
  equipment: ['barbell', 'bench'],
  soreAreas: [],
  healthDetails: '',
  allowedExerciseIds: ['squat', 'bench-press', 'deadlift'],
};

const validPlanAnswer: PlanAnswer = {
  explanation: 'Balanced four-week progression with recovery spacing.',
  weeks: [
    {
      week: 1,
      days: [{ weekDay: 'mon', exercises: [{ exerciseId: 'squat', sets: 4, repMin: 5, repMax: 8, restSeconds: 120 }] }],
    },
    {
      week: 2,
      days: [{ weekDay: 'wed', exercises: [{ exerciseId: 'bench-press', sets: 3, repMin: 6, repMax: 10, restSeconds: 90 }] }],
    },
    {
      week: 3,
      days: [{ weekDay: 'fri', exercises: [{ exerciseId: 'deadlift', sets: 2, repMin: 3, repMax: 5, restSeconds: 180 }] }],
    },
    {
      week: 4,
      days: [{ weekDay: 'sat', exercises: [{ exerciseId: 'row', sets: 3, repMin: 8, repMax: 12, restSeconds: 75 }] }],
    },
  ],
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

  it('returns ok for a valid plan response', async () => {
    const f = reply(200, JSON.stringify(validPlanAnswer));
    const r = await requestPlan(validPlanRequest, 'secret', asFetch(f));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value).toEqual(validPlanAnswer);
  });

  it('maps 502 invalid_answer body to invalid_answer kind', async () => {
    expect(await planKind(asFetch(reply(502, '{"error":"invalid_answer"}')))).toBe('invalid_answer');
  });

  it('maps 401 to wrong_code kind', async () => {
    expect(await planKind(asFetch(reply(401, '{"error":"wrong_code"}')))).toBe('wrong_code');
  });

  it('rejects 200 plan payloads with weightKg inside exercise', async () => {
    const invalid = {
      ...validPlanAnswer,
      weeks: [
        {
          week: 1,
          days: [
            {
              weekDay: 'mon',
              exercises: [{ exerciseId: 'squat', sets: 4, repMin: 5, repMax: 8, restSeconds: 120, weightKg: 100 }],
            },
          ],
        },
        validPlanAnswer.weeks[1],
        validPlanAnswer.weeks[2],
        validPlanAnswer.weeks[3],
      ],
    };
    expect(await planKind(asFetch(reply(200, JSON.stringify(invalid))))).toBe('invalid_answer');
  });

  it('maps caller abort signal to timeout and aborts fetch', async () => {
    const controller = new AbortController();
    const f = vi.fn((_path: string, init?: RequestInit) => {
      const signal = init?.signal as AbortSignal;
      return new Promise<Response>((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')), { once: true });
      });
    });
    const pending = requestPlan(validPlanRequest, 'secret', asFetch(f), controller.signal);
    controller.abort();
    await expect(pending).resolves.toEqual({ ok: false, kind: 'timeout' });
    expect(f).toHaveBeenCalledTimes(1);
  });

  it('maps TimeoutError rejections to timeout kind', async () => {
    const e = new DOMException('timed out', 'TimeoutError');
    expect(await planKind(asFetch(vi.fn().mockRejectedValue(e)))).toBe('timeout');
  });

  it('posts plan requests to the plan route', async () => {
    const f = reply(200, JSON.stringify(validPlanAnswer));
    await requestPlan(validPlanRequest, 'secret', asFetch(f));
    const [path, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(path).toBe(PLAN_ROUTE);
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>)[ACCESS_CODE_HEADER]).toBe('secret');
    expect(init.body).toBe(JSON.stringify(validPlanRequest));
  });
});
