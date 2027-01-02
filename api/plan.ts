/**
 * Layer: api (server route). POST /api/plan asks the model for a training plan.
 */
import { createModelRoute } from './_lib/model-route.js';
import { planRouteDef } from './_lib/plan-route.js';

export default createModelRoute(planRouteDef);
