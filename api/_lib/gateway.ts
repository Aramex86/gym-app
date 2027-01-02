/**
 * Layer: api/_lib (server only). Asks the model, checks the answer against a schema, retries once.
 * WHY: plan step 7 - one time limit covers both tries together.
 */
import { MODEL_TIME_LIMIT_MS } from '../../src/shared/config/model-gateway.js';
import { parse, type Issue, type Schema } from '../../src/shared/libs/schema/index.js';
import type { ModelProvider } from './provider.js';

/** Input of one gateway call. `timeLimitMs` defaults to MODEL_TIME_LIMIT_MS. */
export type AskInput<T> = {
  provider: ModelProvider;
  schema: Schema<T>;
  system: string;
  user: string;
  timeLimitMs?: number;
};

/** Outcome: a checked value, or a failure kind. Never ok for a failed call. */
export type AskResult<T> =
  | { ok: true; value: T; attempts: 1 | 2 }
  | {
      ok: false;
      kind: 'timeout' | 'invalid_answer' | 'provider_limit' | 'server';
      attempts: 1 | 2;
      issue?: Issue;
    };

const FENCE = /^```(?:json)?\s*\n?([\s\S]*?)\n?\s*```$/;

/**
 * Parses model text as JSON, unwrapping one ``` / ```json fence.
 * @param text raw model answer. Does not check shape; use a schema for that.
 */
export function extractJson(text: string): { ok: true; value: unknown } | { ok: false } {
  let body = text.trim();
  const m = FENCE.exec(body);
  if (m) body = m[1].trim();
  try {
    return { ok: true, value: JSON.parse(body) };
  } catch {
    return { ok: false };
  }
}

/**
 * Asks the provider, validates with the schema, retries once on a bad answer.
 * @param input provider, schema, prompts, optional time limit for both tries together.
 * Provider errors return at once (no retry). Do not use it for non-JSON answers.
 */
export async function askModel<T>(input: AskInput<T>): Promise<AskResult<T>> {
  const { provider, schema, system, user } = input;
  const signal = AbortSignal.timeout(input.timeLimitMs ?? MODEL_TIME_LIMIT_MS);
  let issue: Issue | undefined;

  for (const attempts of [1, 2] as const) {
    if (attempts === 2 && signal.aborted) return { ok: false, kind: 'timeout', attempts: 1 };
    const res = await provider.complete({ system, user, signal });
    if (!res.ok) return { ok: false, kind: res.kind, attempts };
    const json = extractJson(res.text);
    issue = undefined;
    if (json.ok) {
      const checked = parse(schema, json.value);
      if (checked.ok) return { ok: true, value: checked.value, attempts };
      issue = checked.issue;
    }
    if (attempts === 2) return { ok: false, kind: 'invalid_answer', attempts, issue };
  }
  // Unreachable: the loop always returns on its second pass.
  return { ok: false, kind: 'server', attempts: 2 };
}
