/** Layer: shared/config tests. Validates the plan-route wire contract boundaries. */
import { describe, expect, it } from 'vitest';
import { planAnswerSchema, planRequestSchema } from '../plan-route.js';

const validRequest = {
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

const validAnswer = {
  explanation: 'Balanced four-week progression with recovery spacing.',
  weeks: [
    {
      week: 1,
      days: [
        {
          weekDay: 'mon',
          exercises: [{ exerciseId: 'squat', sets: 4, repMin: 5, repMax: 8, restSeconds: 120 }],
        },
      ],
    },
    {
      week: 2,
      days: [
        {
          weekDay: 'wed',
          exercises: [{ exerciseId: 'bench-press', sets: 3, repMin: 6, repMax: 10, restSeconds: 90 }],
        },
      ],
    },
    {
      week: 3,
      days: [
        {
          weekDay: 'fri',
          exercises: [{ exerciseId: 'deadlift', sets: 2, repMin: 3, repMax: 5, restSeconds: 180 }],
        },
      ],
    },
    {
      week: 4,
      days: [
        {
          weekDay: 'sat',
          exercises: [{ exerciseId: 'row', sets: 3, repMin: 8, repMax: 12, restSeconds: 75 }],
        },
      ],
    },
  ],
};

describe('plan-route contract', () => {
  it('accepts a valid request and answer pair', () => {
    expect(planRequestSchema.parse(validRequest).ok).toBe(true);
    expect(planAnswerSchema.parse(validAnswer).ok).toBe(true);
  });

  it('rejects request payload with name key', () => {
    const parsed = planRequestSchema.parse({ ...validRequest, name: 'Alex' });
    expect(parsed.ok).toBe(false);
  });

  it('rejects exercise payload with weightKg key as strict no key issue', () => {
    const parsed = planAnswerSchema.parse({
      ...validAnswer,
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
        validAnswer.weeks[1],
        validAnswer.weeks[2],
        validAnswer.weeks[3],
      ],
    });

    expect(parsed.ok).toBe(false);
    if (!parsed.ok) {
      expect(parsed.issue.expected).toBe('no key');
    }
  });

  it('rejects out-of-range sets, reps, and week count', () => {
    expect(
      planAnswerSchema.parse({
        ...validAnswer,
        weeks: [
          {
            ...validAnswer.weeks[0],
            days: [
              {
                weekDay: 'mon',
                exercises: [{ exerciseId: 'squat', sets: 7, repMin: 5, repMax: 8, restSeconds: 120 }],
              },
            ],
          },
          validAnswer.weeks[1],
          validAnswer.weeks[2],
          validAnswer.weeks[3],
        ],
      }).ok,
    ).toBe(false);

    expect(
      planAnswerSchema.parse({
        ...validAnswer,
        weeks: [
          {
            ...validAnswer.weeks[0],
            days: [
              {
                weekDay: 'mon',
                exercises: [{ exerciseId: 'squat', sets: 4, repMin: 5, repMax: 21, restSeconds: 120 }],
              },
            ],
          },
          validAnswer.weeks[1],
          validAnswer.weeks[2],
          validAnswer.weeks[3],
        ],
      }).ok,
    ).toBe(false);

    expect(planAnswerSchema.parse({ ...validAnswer, weeks: validAnswer.weeks.slice(0, 3) }).ok).toBe(false);
  });
});
