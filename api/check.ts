/**
 * Layer: api (server route). POST /api/check: tells the browser whether its access code is right.
 * WHY: plan step 9 - needs no model, so it neither reads LLM_API_KEY nor imports the provider or gateway.
 */
import { checkRequestSchema } from '../src/shared/config/model-gateway.js';
import { guardRequest, jsonResponse } from './_lib/http.js';
import { logEvent } from './_lib/log.js';

/**
 * Handles POST /api/check.
 * @param request incoming request.
 * @returns 200 `{ ok: true }` when the code is right, else the guard's error response.
 * Do not use it for routes that call the model.
 */
export async function handleCheck(request: Request): Promise<Response> {
  const guarded = await guardRequest(request, 'check', checkRequestSchema, { needsModel: false });
  if (!guarded.ok) return guarded.response;
  logEvent({ route: 'check', outcome: 'ok', status: 200 });
  return jsonResponse(200, { ok: true });
}

export default { fetch: handleCheck };
