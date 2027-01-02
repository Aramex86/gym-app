/**
 * Layer: shared/config. Wire contract between the server (api/) and the app for the model gateway.
 * WHY: plan step 3 - `api/` imports this file, so the only import is relative with `.js`
 * (no alias), and nothing here may be a secret or a `VITE_` name.
 */
import { s } from '../libs/schema/index.js';
import type { Schema } from '../libs/schema/index.js';

/** Request header that carries the access code. */
export const ACCESS_CODE_HEADER = 'x-access-code';
/** Largest accepted request body, in bytes. */
export const MAX_BODY_BYTES = 65_536;
/** Time the server gives the model before answering `timeout`, in milliseconds. */
export const MODEL_TIME_LIMIT_MS = 60_000;
/** Route of the code check. */
export const CHECK_ROUTE = '/api/check';

/** Every error kind the app can show. */
export const ERROR_KINDS = [
  'network',
  'wrong_code',
  'timeout',
  'invalid_answer',
  'provider_limit',
  'bad_request',
  'server',
] as const;
/** One error kind the app can show. */
export type ErrorKind = (typeof ERROR_KINDS)[number];
/** Error kinds the server may send; `network` exists only in the app. */
export type ServerErrorKind = Exclude<ErrorKind, 'network'>;

/** HTTP status the server uses for each server error kind. */
export const ERROR_STATUS: Record<ServerErrorKind, number> = {
  wrong_code: 401,
  timeout: 504,
  invalid_answer: 502,
  provider_limit: 429,
  bad_request: 400,
  server: 500,
};

/** Body of every server error answer. Do not use it to accept `network`. */
export const errorAnswerSchema: Schema<{ error: ServerErrorKind }> = s.object({
  error: s.enumOf(['wrong_code', 'timeout', 'invalid_answer', 'provider_limit', 'bad_request', 'server'] as const),
});

/** Body of the check request: exactly `{}`. */
export const checkRequestSchema: Schema<Record<string, never>> = s.object({});

/** Body of a successful check answer. */
export const checkAnswerSchema: Schema<{ ok: true }> = s.object({ ok: s.literal(true) });
