/**
 * Layer: entities. App-side client for the model routes of the server gateway (plan step 10).
 * Data access lives here, not in ui/pages (AGENTS.md "Data"). No screen uses it yet.
 */
import {
  ACCESS_CODE_HEADER,
  CHECK_ROUTE,
  MODEL_TIME_LIMIT_MS,
  checkAnswerSchema,
  errorAnswerSchema,
  type ErrorKind,
} from '@shared/config/model-gateway';
import { PLAN_ROUTE, planAnswerSchema, type PlanAnswer, type PlanRequest } from '@shared/config/plan-route';
import { parse, type Schema } from '@shared/libs/schema';

/** Outcome of a model route call: the validated value, or the error kind to show. */
export type ModelResult<T> = { ok: true; value: T } | { ok: false; kind: ErrorKind };

/** Client wait limit: the server limit plus a margin so the server answers `timeout` first. */
export const CLIENT_TIME_LIMIT_MS = MODEL_TIME_LIMIT_MS + 15_000;

const fail = (kind: ErrorKind): { ok: false; kind: ErrorKind } => ({ ok: false, kind });

async function readJson(response: Response): Promise<unknown> {
  try {
    return JSON.parse(await response.text());
  } catch {
    return undefined;
  }
}

/**
 * POST a JSON body to a model route and validate the answer.
 * @param path route path, e.g. CHECK_ROUTE
 * @param body request body, sent as JSON
 * @param answer schema of the 2xx body
 * @param accessCode code sent in the access header
 * @param fetchImpl fetch replacement for tests
 * Never returns response text in an error. Not for routes that do not use the access code.
 */
export async function postModelRoute<T>(
  path: string,
  body: unknown,
  answer: Schema<T>,
  accessCode: string,
  fetchImpl: typeof fetch = (...a) => fetch(...a),
  signal?: AbortSignal,
): Promise<ModelResult<T>> {
  // WHY: review P1 - header values must be byte strings; fetch would throw a TypeError that reads as 'network'
  if (/[^\x00-\xFF]/.test(accessCode)) return fail('wrong_code');
  let response: Response;
  const timeoutSignal = AbortSignal.timeout(CLIENT_TIME_LIMIT_MS);
  const requestSignal = signal ? AbortSignal.any([timeoutSignal, signal]) : timeoutSignal;
  try {
    response = await fetchImpl(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', [ACCESS_CODE_HEADER]: accessCode },
      body: JSON.stringify(body),
      signal: requestSignal,
    });
  } catch (e) {
    const name = (e as { name?: string } | null)?.name;
    return fail(name === 'AbortError' || name === 'TimeoutError' ? 'timeout' : 'network');
  }
  const json = await readJson(response);
  if (!response.ok) {
    const err = parse(errorAnswerSchema, json);
    return fail(err.ok ? err.value.error : 'server');
  }
  const parsed = parse(answer, json);
  return parsed.ok ? { ok: true, value: parsed.value } : fail('invalid_answer');
}

/** Ask the server whether an access code is right. */
export function checkAccessCode(code: string, fetchImpl?: typeof fetch): Promise<ModelResult<{ ok: true }>> {
  return postModelRoute(CHECK_ROUTE, {}, checkAnswerSchema, code, fetchImpl);
}

/** Ask the server for a generated plan and validate the answer body in the client. */
export function requestPlan(
  request: PlanRequest,
  code: string,
  fetchImpl?: typeof fetch,
  signal?: AbortSignal,
): Promise<ModelResult<PlanAnswer>> {
  return postModelRoute(PLAN_ROUTE, request, planAnswerSchema, code, fetchImpl, signal);
}
