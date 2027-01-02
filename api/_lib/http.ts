/**
 * Layer: api/_lib (server only). Request guard and JSON answers shared by every route.
 * WHY: plan step 5 - checks run in a fixed order and the body is read only after the code is right.
 */
import {
  ACCESS_CODE_HEADER,
  ERROR_STATUS,
  MAX_BODY_BYTES,
  type ServerErrorKind,
} from '../../src/shared/config/model-gateway.js';
import { parse, type Issue, type Schema } from '../../src/shared/libs/schema/index.js';
import { codesMatch } from './access.js';
import { readServerEnv, type ServerEnv } from './env.js';
import { logEvent } from './log.js';

/**
 * Builds a JSON response.
 * @param status HTTP status.
 * @param body value to serialize.
 * @param headers extra headers.
 */
export function jsonResponse(status: number, body: unknown, headers?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });
}

/**
 * Builds an error answer `{ error: kind }`.
 * @param kind the server error kind.
 * @param status override; defaults to ERROR_STATUS[kind].
 */
export function errorResponse(kind: ServerErrorKind, status: number = ERROR_STATUS[kind]): Response {
  return jsonResponse(status, { error: kind });
}

/** Result of guardRequest: the parsed body and env, or the response to send. */
export type Guarded<T> = { ok: true; body: T; env: ServerEnv } | { ok: false; response: Response };

function fail(
  route: string,
  kind: ServerErrorKind,
  status: number,
  extra?: { missing?: string[]; issue?: Issue },
  headers?: Record<string, string>,
): { ok: false; response: Response } {
  logEvent({ route, outcome: kind, status, ...extra });
  return { ok: false, response: jsonResponse(status, { error: kind }, headers) };
}

/** Reads the body up to MAX_BODY_BYTES; returns null when it is larger. */
async function readLimited(request: Request): Promise<string | null> {
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const all = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    all.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(all);
}

/**
 * Checks env, method, access code, content type, size and JSON shape, in that order.
 * @param request the incoming request.
 * @param route route name for the log.
 * @param schema shape of the expected body.
 * @param opts `needsModel` true when the route calls the model.
 * @returns the parsed body and env, or the response to send. Do not read the body before calling it.
 */
export async function guardRequest<T>(
  request: Request,
  route: string,
  schema: Schema<T>,
  opts: { needsModel: boolean },
): Promise<Guarded<T>> {
  const read = readServerEnv(opts.needsModel);
  if (!read.ok) return fail(route, 'server', 500, { missing: read.missing });
  const env = read.env;

  if (request.method !== 'POST') return fail(route, 'bad_request', 405, undefined, { Allow: 'POST' });

  if (!codesMatch(request.headers.get(ACCESS_CODE_HEADER), env.accessCode)) {
    return fail(route, 'wrong_code', 401);
  }

  if (!(request.headers.get('content-type') ?? '').startsWith('application/json')) {
    return fail(route, 'bad_request', 415);
  }

  const length = request.headers.get('content-length');
  if (length !== null && Number(length) > MAX_BODY_BYTES) return fail(route, 'bad_request', 413);

  const text = await readLimited(request);
  if (text === null) return fail(route, 'bad_request', 413);

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return fail(route, 'bad_request', 400);
  }

  const result = parse(schema, json);
  if (!result.ok) return fail(route, 'bad_request', 400, { issue: result.issue });
  return { ok: true, body: result.value, env };
}
