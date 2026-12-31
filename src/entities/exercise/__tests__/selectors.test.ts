/* entities/exercise/__tests__/selectors — behavior tests for the pure catalogue
   selectors (FSAA entities layer). Synthetic records come from one typed
   factory; the real catalogue is only read, never duplicated. No mocks. */

import { describe, expect, it } from 'vitest';

import { EXERCISES } from '../catalogue';
import {
  selectByEquipment,
  selectReplacements,
  selectWithoutSoreAreas,
} from '../selectors';
import type { Equipment, Exercise, SoreArea } from '../types';

/**
 * Synthetic exercise with one valid default shape. Negative tests override
 * only the field under test, so a fix passing for an unrelated malformed
 * fixture cannot slip through.
 */
function makeExercise(overrides: Partial<Exercise> = {}): Exercise {
  return {
    id: 'base',
    name: 'Базовое упражнение',
    muscleGroups: ['chest'],
    equipment: 'machines',
    soreAreas: [],
    weightStepKg: 2.5,
    startingWeightKg: 10,
    repRange: { min: 8, max: 12 },
    replacementIds: [],
    ...overrides,
  };
}

describe('selectByEquipment', () => {
  it('keeps only requested equipment in source order, without duplicates or mutation', () => {
    const kept = makeExercise({ id: 'kept', equipment: 'machines' });
    const dropped = makeExercise({ id: 'kept', equipment: 'barbell' }); // WHY: twin differs only in equipment
    const other = makeExercise({ id: 'other', name: 'Второе упражнение', equipment: 'dumbbells' });
    const source = [dropped, kept, other];
    const filter: readonly Equipment[] = ['dumbbells', 'machines', 'dumbbells'];
    const result = selectByEquipment(filter, source);
    // Source order wins over filter order: machines entry appears before dumbbells.
    expect(result.map((exercise) => exercise.id)).toEqual(['kept', 'other']);
    expect(result[0]).toBe(kept);
    expect(result[1]).toBe(other);
    expect(source.map((exercise) => exercise.id)).toEqual(['kept', 'kept', 'other']);
    expect(filter).toEqual(['dumbbells', 'machines', 'dumbbells']);
  });

  it('returns [] for an empty available-equipment list even with a nonempty source', () => {
    const source = [makeExercise({ id: 'first' })];
    expect(selectByEquipment([], source)).toEqual([]);
  });
});

describe('selectWithoutSoreAreas', () => {
  it('rejects any single intersecting sore area and keeps an otherwise identical exercise', () => {
    const hurting = makeExercise({ id: 'either', soreAreas: ['knees'] });
    const safe = makeExercise({ id: 'either', soreAreas: [] }); // WHY: twin differs only in soreAreas
    const source = [hurting, safe];
    const result = selectWithoutSoreAreas(['knees', 'wrists'], source);
    expect(result).toHaveLength(1);
    expect(result[0]).toBe(safe);
  });

  it('returns all entries in a new array for empty exclusions', () => {
    const source = [makeExercise({ id: 'first' }), makeExercise({ id: 'second', name: 'Второе' })];
    const result = selectWithoutSoreAreas([], source);
    expect(result).not.toBe(source);
    expect(result.map((exercise) => exercise.id)).toEqual(['first', 'second']);
  });
});

describe('selectReplacements', () => {
  /* Shared scene: each rejected candidate fails exactly one reason, so a fix
     matching on the wrong predicate cannot pass. */
  const original = makeExercise({
    id: 'original',
    name: 'Требует замены',
    soreAreas: ['shoulders', 'elbows'],
    replacementIds: ['compatible', 'elbow-tagged', 'wrong-equipment'],
  });
  const compatible = makeExercise({ id: 'compatible', equipment: 'machines' });
  const elbowTagged = makeExercise({
    id: 'elbow-tagged',
    name: 'Тег локти',
    equipment: 'machines',
    soreAreas: ['elbows'],
  });
  const wrongEquipment = makeExercise({
    id: 'wrong-equipment',
    name: 'Чужой инвентарь',
    equipment: 'barbell',
  });
  const undeclared = makeExercise({ id: 'undeclared', name: 'Не заявлен', equipment: 'machines' });
  const scene = [original, wrongEquipment, compatible, elbowTagged, undeclared];
  const availableEquipment: readonly Equipment[] = ['machines'];
  const excludedSoreAreas: readonly SoreArea[] = ['elbows'];

  it('keeps only candidates passing every gate, ignoring undeclared look-alikes', () => {
    const result = selectReplacements(
      'original',
      availableEquipment,
      excludedSoreAreas,
      scene,
    );
    expect(result.map((exercise) => exercise.id)).toEqual(['compatible']);
    expect(result[0]).toBe(compatible);
  });

  it('returns [] when a known original has no compatible candidates', () => {
    const lonely = makeExercise({
      id: 'lonely',
      replacementIds: ['kneeTagged'],
    });
    const kneeTagged = makeExercise({
      id: 'kneeTagged',
      name: 'Тег колени',
      equipment: 'machines',
      soreAreas: ['knees'],
    });
    expect(selectReplacements('lonely', ['machines'], ['knees'], [lonely, kneeTagged])).toEqual([]);
  });

  it('throws RangeError with the exact message for an unknown id', () => {
    expect(() => selectReplacements('ghost', availableEquipment, excludedSoreAreas, scene)).toThrow(
      RangeError,
    );
    expect(() => selectReplacements('ghost', availableEquipment, excludedSoreAreas, scene)).toThrow(
      'Unknown exercise id: ghost',
    );
  });
});

describe('selectors on the authored catalogue (no injected source)', () => {
  it('selectByEquipment keeps only the requested equipment', () => {
    const result = selectByEquipment(['barbell']);
    expect(result.length).toBeGreaterThan(0);
    for (const exercise of result) expect(exercise.equipment).toBe('barbell');
  });

  it('selectWithoutSoreAreas with empty exclusions returns every catalogue entry, freshly built', () => {
    const result = selectWithoutSoreAreas([]);
    expect(result).not.toBe(EXERCISES);
    expect(result.length).toBe(EXERCISES.length);
  });

  it('selectReplacements returns only declared replacement ids for a real id', () => {
    const declared = ['barbell-lying-fly', 'machine-pec-fly'];
    const result = selectReplacements('barbell-bench-press', ['barbell', 'machines'], ['elbows']);
    expect(result.map((exercise) => exercise.id)).toEqual(declared);
    for (const exercise of result) {
      expect(declared).toContain(exercise.id);
      expect(['barbell', 'machines']).toContain(exercise.equipment);
      expect(exercise.soreAreas).not.toContain('elbows');
    }
  });
});

