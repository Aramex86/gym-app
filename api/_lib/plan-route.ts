/**
 * Layer: api/_lib (server only). Route definition for POST /api/plan model generation.
 */
import {
  PLAN_WEEK_COUNT,
  planAnswerSchema,
  planRequestSchema,
  type PlanAnswer,
  type PlanRequest,
} from '../../src/shared/config/plan-route.js';
import type { ModelRouteDef } from './model-route.js';

/**
 * Route contract and prompt builder for plan generation.
 * Do not use it for non-plan model calls.
 */
export const planRouteDef: ModelRouteDef<PlanRequest, PlanAnswer> = {
  route: 'plan',
  request: planRequestSchema,
  answer: planAnswerSchema,
  prompt(req) {
    return {
      system:
        'You are a fitness planning assistant. Reply with JSON only that matches the required schema. Build exactly weeks 1..4. For each week, include exactly one day for each chosen weekDay from the request days list and use only those weekDay values. Use only exerciseId values from allowedExerciseIds. Never include kilograms, never include the name field, and keep explanation as a single line.',
      user: JSON.stringify(req),
    };
  },
  fakeAnswer(req) {
    const ids = req.allowedExerciseIds;
    const perDay = Math.min(4, ids.length);
    return {
      // WHY: step 2 requires this exact test marker text for the fake mode answer.
      explanation: 'Тестовый план',
      weeks: Array.from({ length: PLAN_WEEK_COUNT }, (_, weekIndex) => ({
        week: weekIndex + 1,
        days: req.days.map((weekDay, dayIndex) => ({
          weekDay,
          exercises: Array.from({ length: perDay }, (_, exerciseIndex) => ({
            exerciseId: ids[(dayIndex + exerciseIndex) % ids.length],
            sets: 3,
            repMin: 8,
            repMax: 12,
            restSeconds: 90,
          })),
        })),
      })),
    };
  },
};
