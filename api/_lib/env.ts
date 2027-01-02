/**
 * Layer: api/_lib (server only). Reads the server environment at call time.
 * WHY: plan step 4 - no module-level cache, so `vi.stubEnv` works; no `@types/node`.
 */

/** Validated server settings. `apiKey`/`model` are '' when not required. */
export type ServerEnv = { mode: 'fake' | 'live'; accessCode: string; apiKey: string; model: string };

/**
 * Reads and checks the environment.
 * @param needsModel true when the route calls the model (needs key and model in live mode).
 * @returns the settings, or the NAMES (never values) of what is missing or invalid.
 * Do not use it for values that must be cached across calls.
 */
export function readServerEnv(
  needsModel: boolean,
): { ok: true; env: ServerEnv } | { ok: false; missing: string[] } {
  const vars = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};
  const missing: string[] = [];

  const rawMode = vars.LLM_MODE ?? '';
  let mode: 'fake' | 'live' = 'live';
  if (rawMode === 'fake') mode = 'fake';
  else if (rawMode !== '' && rawMode !== 'live') missing.push('LLM_MODE');

  const accessCode = vars.APP_ACCESS_CODE ?? '';
  if (accessCode === '') missing.push('APP_ACCESS_CODE');

  let apiKey = '';
  let model = '';
  if (needsModel && mode === 'live') {
    apiKey = vars.LLM_API_KEY ?? '';
    model = vars.LLM_MODEL ?? '';
    if (apiKey === '') missing.push('LLM_API_KEY');
    if (model === '') missing.push('LLM_MODEL');
  }

  if (missing.length > 0) return { ok: false, missing };
  return { ok: true, env: { mode, accessCode, apiKey, model } };
}
