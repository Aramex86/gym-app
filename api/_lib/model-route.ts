/**
 * Layer: api/_lib (server only). Shared handler for every route that asks the model.
 * WHY: plan step 8 - guard, provider choice, ask, answer and one log line live here once.
 */
import type { Schema } from '../../src/shared/libs/schema/index.js';
import { askModel } from './gateway.js';
import { createFakeProvider } from './fake-provider.js';
import { errorResponse, guardRequest, jsonResponse } from './http.js';
import { logEvent } from './log.js';
import { createOllamaProvider, type ModelProvider } from './provider.js';

/** Definition of one model route. `route` is used only in logs. */
export type ModelRouteDef<Req, Ans> = {
  route: string;
  request: Schema<Req>;
  answer: Schema<Ans>;
  prompt(req: Req): { system: string; user: string };
  /** The fixed answer of LLM_MODE=fake; it still passes the answer schema. */
  fakeAnswer: Ans | ((req: Req) => Ans);
};

/** Test-only overrides. Do not set in production code. */
export type RouteDeps = { provider?: ModelProvider; timeLimitMs?: number };

/**
 * Handles one request of a model route.
 * @param request incoming request.
 * @param def the route definition.
 * @param deps test overrides.
 * @returns 200 with the checked answer, or `{ error: kind }` with the status of ERROR_STATUS.
 */
export async function handleModelRoute<Req, Ans>(
  request: Request,
  def: ModelRouteDef<Req, Ans>,
  deps: RouteDeps = {},
): Promise<Response> {
  const guarded = await guardRequest(request, def.route, def.request, { needsModel: true });
  if (!guarded.ok) return guarded.response;
  const { body, env } = guarded;
  const fakeAnswer =
    typeof def.fakeAnswer === 'function'
      ? (def.fakeAnswer as (req: Req) => Ans)(body)
      : def.fakeAnswer;

  const provider =
    deps.provider ??
    (env.mode === 'fake'
      ? createFakeProvider([JSON.stringify(fakeAnswer)])
      : createOllamaProvider({ apiKey: env.apiKey, model: env.model }));

  const started = Date.now();
  const { system, user } = def.prompt(body);
  const result = await askModel({
    provider,
    schema: def.answer,
    system,
    user,
    timeLimitMs: deps.timeLimitMs,
  });
  const ms = Date.now() - started;

  if (result.ok) {
    logEvent({ route: def.route, outcome: 'ok', status: 200, attempts: result.attempts, ms });
    return jsonResponse(200, result.value);
  }
  const response = errorResponse(result.kind);
  logEvent({
    route: def.route,
    outcome: result.kind,
    status: response.status,
    attempts: result.attempts,
    ms,
    issue: result.issue,
  });
  return response;
}

/**
 * Wraps a definition into an object with a `fetch` handler, for an `api/*.ts` default export.
 * @param def the route definition.
 */
export function createModelRoute<Req, Ans>(def: ModelRouteDef<Req, Ans>): {
  fetch(request: Request): Promise<Response>;
} {
  return { fetch: (request) => handleModelRoute(request, def) };
}
