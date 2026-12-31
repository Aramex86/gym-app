/* entities/exercise/__tests__/public-api — wiring test for the exercise
   barrel (FSAA entities layer). It proves that importing from ../index
   resolves both runtime values and types. It is NOT a replacement for the
   integrity (catalogue.test.ts) or selector-behavior (selectors.test.ts)
   suites: it only smoke-checks the exported surface. */

import { describe, expect, it } from 'vitest';

import {
  EQUIPMENT,
  EXERCISES,
  MUSCLE_GROUPS,
  SORE_AREAS,
  selectByEquipment,
  selectReplacements,
  selectWithoutSoreAreas,
  type Equipment,
  type Exercise,
} from '../index';

describe('exercise public API barrel', () => {
  it('exposes the runtime value lists from types through the barrel', () => {
    expect(EQUIPMENT.length).toBeGreaterThan(0);
    expect(MUSCLE_GROUPS.length).toBeGreaterThan(0);
    expect(SORE_AREAS.length).toBeGreaterThan(0);
  });

  it('exports a nonempty catalogue whose first entry is a valid Exercise', () => {
    expect(EXERCISES.length).toBeGreaterThan(0);
    // WHY: also proves type-level wiring — assignment must compile.
    const first: Exercise | undefined = EXERCISES[0];
    expect(first).toBeDefined();
  });

  it('selectByEquipment through the barrel keeps the first entry id', () => {
    const first = EXERCISES[0];
    const equipment: readonly Equipment[] = [first.equipment];
    const kept = selectByEquipment(equipment);
    expect(kept.some((exercise) => exercise.id === first.id)).toBe(true);
  });

  it('selectWithoutSoreAreas([]) through the barrel returns the full catalogue', () => {
    const kept = selectWithoutSoreAreas([]);
    expect(kept).toHaveLength(EXERCISES.length);
  });

  it('selectReplacements stays callable through the barrel for a known id', () => {
    const first = EXERCISES[0];
    const replacements = selectReplacements(first.id, [first.equipment], []);
    expect(Array.isArray(replacements)).toBe(true);
  });
});
