/* entities/exercise/index — the ONLY public import surface of the exercise
   entity slice (FSAA entities layer). Features and other entities import
   from here, never from ./types, ./catalogue or ./selectors directly.
   Explicit named exports only: no default export, no test helpers. */

export type {
  Equipment,
  Exercise,
  MuscleGroup,
  RepRange,
  SoreArea,
} from './types';
export { EQUIPMENT, MUSCLE_GROUPS, SORE_AREAS } from './types';
export { EXERCISES } from './catalogue';
export {
  selectByEquipment,
  selectWithoutSoreAreas,
  selectReplacements,
} from './selectors';
