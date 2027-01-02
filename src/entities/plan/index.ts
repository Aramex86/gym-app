/* entities/plan — the public import surface of the plan slice (FSAA entities
   layer): types, the generator, the schedule helper, the health basis and
   the stored versions. Templates stay internal. */

export type {
  HealthBasis,
  PlanContent,
  PlanDay,
  PlanExercise,
  PlanWeek,
  PlanWeekNumber,
  StoredPlan,
} from './types';
export { PLAN_SCHEMA_VERSION, PLAN_WEEKS } from './types';
export { allowedExercises, generatePlan, type PlanInput } from './generate';
export {
  buildPlanRequest,
  checkModelPlan,
  planFromModel,
  type ModelPlanSource,
  type PlanCheckFailure,
} from './model-plan';
export { currentWeek, planDayDate } from './schedule';
export { healthBasis, sameHealth } from './basis';
export { planRecord, readCurrentPlan, savePlanVersion, saveProfileWithPlan } from './api';
