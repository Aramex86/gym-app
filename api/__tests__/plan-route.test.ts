/** Layer: api tests. Step 2: POST /api/plan route and contract wiring. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parse } from '../../src/shared/libs/schema/index.js';
import { planAnswerSchema, type PlanRequest } from '../../src/shared/config/plan-route.js';
import { createFakeProvider } from '../_lib/fake-provider.js';
import { handleModelRoute } from '../_lib/model-route.js';
import { planRouteDef } from '../_lib/plan-route.js';
import { TEST_CODE } from './fixtures.js';

const validRequest: PlanRequest = {
  goal: 'strength',
  heightCm: 180,
  weightKg: 80,
  age: 30,
  experience: 'beginner',
  breakMonths: 0,
  days: ['mon', 'wed', 'fri'],
  minutes: 60,
  equipment: [],
  soreAreas: [],
  healthDetails: '',
  allowedExerciseIds: ['push-up', 'squat', 'row', 'plank', 'lunge'],
};

const validAnswer = {
  explanation: 'plan',
  weeks: [1, 2, 3, 4].map((week) => ({
    week,
    days: validRequest.days.map((weekDay) => ({
      weekDay,
      exercises: validRequest.allowedExerciseIds.slice(0, 4).map((exerciseId) => ({
        exerciseId,
        sets: 3,
        repMin: 8,
        repMax: 12,
        restSeconds: 90,
      })),
    })),
  })),
};

function req(init: { code?: string | null; body?: unknown } = {}): Request {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  const code = init.code === undefined ? TEST_CODE : init.code;
  if (code !== null) headers['x-access-code'] = code;
  return new Request('http://localhost/api/plan', {
    method: 'POST',
    headers,
    body: JSON.stringify(init.body ?? validRequest),
  });
}

const run = (request: Request, timeLimitMs?: number) =>
  handleModelRoute(request, planRouteDef, {
    provider: createFakeProvider([JSON.stringify(validAnswer)]),
    timeLimitMs,
  });

beforeEach(() => {
  vi.stubEnv('APP_ACCESS_CODE', TEST_CODE);
  vi.stubEnv('LLM_MODE', 'fake');
  vi.stubEnv('LLM_API_KEY', '');
  vi.stubEnv('LLM_MODEL', '');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('api/plan', () => {
  it('returns 200 for a good answer and body matches planAnswerSchema', async () => {
    const res = await run(req());
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(parse(planAnswerSchema, json).ok).toBe(true);
  });

  it('returns 502 invalid_answer when answer has weightKg in exercise twice', async () => {
    const invalid = JSON.stringify({
      explanation: 'ok',
      weeks: [
        {
          week: 1,
          days: [
            {
              weekDay: 'mon',
              exercises: [{ exerciseId: 'push-up', sets: 3, repMin: 8, repMax: 12, restSeconds: 90, weightKg: 20 }],
            },
          ],
        },
        {
          week: 2,
          days: [
            {
              weekDay: 'mon',
              exercises: [{ exerciseId: 'push-up', sets: 3, repMin: 8, repMax: 12, restSeconds: 90, weightKg: 20 }],
            },
          ],
        },
        {
          week: 3,
          days: [
            {
              weekDay: 'mon',
              exercises: [{ exerciseId: 'push-up', sets: 3, repMin: 8, repMax: 12, restSeconds: 90, weightKg: 20 }],
            },
          ],
        },
        {
          week: 4,
          days: [
            {
              weekDay: 'mon',
              exercises: [{ exerciseId: 'push-up', sets: 3, repMin: 8, repMax: 12, restSeconds: 90, weightKg: 20 }],
            },
          ],
        },
      ],
    });
    const provider = createFakeProvider([invalid, invalid]);
    const res = await handleModelRoute(req(), planRouteDef, { provider });
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: 'invalid_answer' });
  });

  it('returns 504 timeout on hanging provider with small time limit', async () => {
    const provider = createFakeProvider(['hang']);
    const res = await handleModelRoute(req(), planRouteDef, { provider, timeLimitMs: 20 });
    expect(res.status).toBe(504);
    expect(await res.json()).toEqual({ error: 'timeout' });
  });

  it('returns 400 when request has forbidden name key', async () => {
    const res = await run(req({ body: { ...validRequest, name: 'Alex' } }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'bad_request' });
  });

  it('returns 401 without access code', async () => {
    const res = await run(req({ code: null }));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'wrong_code' });
  });
});
