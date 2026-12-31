/* entities/exercise/__tests__/catalogue — integrity tests for the authored
   exercise catalogue (FSAA entities layer). Pure data checks against the
   closed lists from ../types: no browser, storage, network or mocks. */

import { describe, expect, it } from 'vitest';

import { EXERCISES } from '../catalogue';
import {
  EQUIPMENT,
  MUSCLE_GROUPS,
  SORE_AREAS,
  type Exercise,
  type Equipment,
  type MuscleGroup,
  type SoreArea,
} from '../types';

/** Exact weight step required per equipment value (plan section, step 2). */
const WEIGHT_STEP_KG: Readonly<Record<Equipment, number | null>> = {
  barbell: 2.5,
  dumbbells: 2,
  cables: 2.5,
  machines: 2.5,
  'pull-up-bar': null,
  kettlebells: 4,
  'body-weight': null,
};

const byId = new Map(EXERCISES.map((exercise) => [exercise.id, exercise]));

/**
 * Replacement predicate from the plan: a replacement must share at least one
 * exact muscle group with the original and, when the original tags sore
 * areas, must lack at least one of them.
 */
const isValidReplacement = (original: Exercise, replacement: Exercise): boolean =>
  original.muscleGroups.some((muscle) => replacement.muscleGroups.includes(muscle)) &&
  (original.soreAreas.length === 0 ||
    original.soreAreas.some((area) => !replacement.soreAreas.includes(area)));

describe('catalogue size and identity', () => {
  it('has a nonempty catalogue of 60–80 exercises', () => {
    expect(EXERCISES.length).toBeGreaterThanOrEqual(60);
    expect(EXERCISES.length).toBeLessThanOrEqual(80);
  });

  it('uses unique kebab-case Latin ids', () => {
    const ids = EXERCISES.map((exercise) => exercise.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(id, `id ${id} must match the Latin pattern`).toMatch(
        /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/,
      );
    }
  });

  it('uses unique trimmed Russian names with Cyrillic letters', () => {
    const names = EXERCISES.map((exercise) => exercise.name);
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) {
      expect(name.trim(), `name "${name}" must be trimmed`).toBe(name);
      expect(name, `name "${name}" must contain Cyrillic`).toMatch(
        /[А-Яа-яЁё]/u,
      );
    }
  });
});

describe('record shape', () => {
  it('gives every exercise at least one muscle without duplicates', () => {
    for (const exercise of EXERCISES) {
      expect(
        exercise.muscleGroups.length,
        `${exercise.id} needs at least one muscle group`,
      ).toBeGreaterThanOrEqual(1);
      expect(new Set(exercise.muscleGroups).size).toBe(
        exercise.muscleGroups.length,
      );
    }
  });

  it('never duplicates a sore-area tag within an entry', () => {
    for (const exercise of EXERCISES) {
      expect(new Set(exercise.soreAreas).size).toBe(
        exercise.soreAreas.length,
      );
    }
  });

  it('uses integer rep bounds with min >= 1 and max >= min', () => {
    for (const exercise of EXERCISES) {
      const { min, max } = exercise.repRange;
      expect(Number.isInteger(min), `${exercise.id} min must be integer`).toBe(
        true,
      );
      expect(Number.isInteger(max), `${exercise.id} max must be integer`).toBe(
        true,
      );
      expect(
        min,
        `${exercise.id} min must be at least 1`,
      ).toBeGreaterThanOrEqual(1);
      expect(
        max,
        `${exercise.id} max must be at least min`,
      ).toBeGreaterThanOrEqual(min);
    }
  });
});

describe('equipment coverage', () => {
  it('uses every equipment value at least once', () => {
    const used = new Set(EXERCISES.map((exercise) => exercise.equipment));
    for (const equipment of EQUIPMENT) {
      expect(
        used.has(equipment),
        `equipment ${equipment} has no exercises`,
      ).toBe(true);
    }
  });

  it('has at least two exercises for unweighted equipment', () => {
    for (const equipment of ['pull-up-bar', 'kettlebells', 'body-weight'] as const) {
      const count = EXERCISES.filter(
        (exercise) => exercise.equipment === equipment,
      ).length;
      expect(
        count,
        `equipment ${equipment} must have at least two exercises`,
      ).toBeGreaterThanOrEqual(2);
    }
  });
});

describe.each([...EQUIPMENT] as const)('weights for %s', (equipment) => {
  const exercises = EXERCISES.filter(
    (exercise) => exercise.equipment === equipment,
  );

  it('matches the required weight step and starting load', () => {
    const step = WEIGHT_STEP_KG[equipment];
    expect(exercises.length).toBeGreaterThan(0);
    for (const exercise of exercises) {
      expect(exercise.weightStepKg).toBe(step);
      if (step === null) {
        expect(exercise.startingWeightKg).toBeNull();
      } else {
        expect(exercise.startingWeightKg).not.toBeNull();
        const start = exercise.startingWeightKg as number;
        expect(start).toBeGreaterThan(0);
        expect(Number.isFinite(start)).toBe(true);
        expect(
          Math.abs(start / step - Math.round(start / step)),
          `${exercise.id} starting weight ${start} must align to step ${step}`,
        ).toBeLessThan(1e-9);
      }
    }
  });
});

describe('replacements', () => {
  it('gives every entry at least one distinct replacement', () => {
    for (const exercise of EXERCISES) {
      expect(
        exercise.replacementIds.length,
        `${exercise.id} needs at least one replacement`,
      ).toBeGreaterThanOrEqual(1);
      expect(
        exercise.replacementIds.every((id) => id !== exercise.id),
        `${exercise.id} must not reference itself`,
      ).toBe(true);
      expect(
        new Set(exercise.replacementIds).size,
        `${exercise.id} must not duplicate a replacement id`,
      ).toBe(exercise.replacementIds.length);
    }
  });

  it('resolves every replacement id in the catalogue', () => {
    for (const exercise of EXERCISES) {
      for (const id of exercise.replacementIds) {
        expect(byId.has(id), `${exercise.id} references unknown id ${id}`).toBe(
          true,
        );
      }
    }
  });

  it('keeps a shared muscle group and lets the replacement drop one sore area', () => {
    for (const exercise of EXERCISES) {
      for (const id of exercise.replacementIds) {
        const replacement = byId.get(id) as Exercise;
        const shared = exercise.muscleGroups.some((muscle) =>
          replacement.muscleGroups.includes(muscle),
        );
        expect(shared, `${exercise.id} -> ${id} must share a muscle`).toBe(true);
        const dropsSomething =
          exercise.soreAreas.length === 0 ||
          exercise.soreAreas.some((area) => !replacement.soreAreas.includes(area));
        expect(
          dropsSomething,
          `${exercise.id} -> ${id} must lack at least one original sore area`,
        ).toBe(true);
      }
    }
  });

  it('does not require disjoint sore areas for a replacement (documented rule)', () => {
    // WHY: plan step 2, test 8 - an original tagged ['shoulders', 'elbows']
    // may be replaced by an otherwise valid exercise tagged ['shoulders'];
    // demanding fully disjoint sore-area arrays would be the wrong rule.
    const original = {
      id: 'fixture-original',
      name: 'Фикстура жимовая',
      muscleGroups: ['shoulders'],
      equipment: 'barbell',
      soreAreas: ['shoulders', 'elbows'],
      weightStepKg: 2.5,
      startingWeightKg: 20,
      repRange: { min: 6, max: 10 },
      replacementIds: [],
    } as const satisfies Exercise;
    const replacement = {
      id: 'fixture-replacement',
      name: 'Фикстура маховая',
      muscleGroups: ['shoulders'],
      equipment: 'dumbbells',
      soreAreas: ['shoulders'],
      weightStepKg: 2,
      startingWeightKg: 6,
      repRange: { min: 8, max: 12 },
      replacementIds: [],
    } as const satisfies Exercise;
    expect(isValidReplacement(original, replacement)).toBe(true);
  });
});

describe('weighted coverage matrix', () => {
  // WHY: owner decision 2026-12-31 replaces the plan's per-equipment matrix:
  // the card means the four weighted equipment values TOGETHER. Pooled, every
  // one of the ten muscle groups needs at least two exercises with no sore
  // area excluded, and the six card groups additionally need at least two for
  // each single sore area. All 72 records and their authored tags stay.
  const POOLED_EQUIPMENT: readonly Equipment[] = [
    'barbell',
    'dumbbells',
    'cables',
    'machines',
  ];
  const CARD_MUSCLES = [
    'chest',
    'back',
    'shoulders',
    'glutes',
    'quadriceps',
    'hamstrings',
  ] as const satisfies readonly MuscleGroup[];

  const POOLED_LABEL = 'barbell+dumbbells+cables+machines';
  const pool = EXERCISES.filter((exercise) =>
    POOLED_EQUIPMENT.includes(exercise.equipment),
  );

  const countMatches = (muscle: MuscleGroup, soreArea: SoreArea | 'none') =>
    pool.filter(
      (exercise) =>
        exercise.muscleGroups.includes(muscle) &&
        (soreArea === 'none' || !exercise.soreAreas.includes(soreArea)),
    ).length;

  it('builds the matrix from a nonempty pooled pool', () => {
    expect(pool.length).toBeGreaterThan(0);
  });

  it('covers every muscle group with two choices when nothing is excluded', () => {
    for (const muscle of MUSCLE_GROUPS) {
      expect(
        countMatches(muscle, 'none'),
        `coverage ${POOLED_LABEL} × none × ${muscle}`,
      ).toBeGreaterThanOrEqual(2);
    }
  });

  const combos: Array<[SoreArea | 'none', MuscleGroup]> = [];
  for (const soreArea of ['none', ...SORE_AREAS] as const) {
    for (const muscle of CARD_MUSCLES) {
      combos.push([soreArea, muscle]);
    }
  }

  it.each(combos)('covers %s × %s with two choices', (soreArea, muscle) => {
    expect(
      countMatches(muscle, soreArea),
      `coverage ${POOLED_LABEL} × ${soreArea} × ${muscle}`,
    ).toBeGreaterThanOrEqual(2);
  });
});
