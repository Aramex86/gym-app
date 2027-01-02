/**
 * Layer: api/_lib (server only). One structured log line per request.
 * WHY: plan step 4 - only 7 known keys are copied, so a body, key or answer can never reach the log.
 */
import type { ServerErrorKind } from '../../src/shared/config/model-gateway.js';
import type { Issue } from '../../src/shared/libs/schema/index.js';

/** The only fields a log line may hold. */
export type LogEvent = {
  route: string;
  outcome: 'ok' | ServerErrorKind;
  status: number;
  attempts?: number;
  ms?: number;
  missing?: string[];
  issue?: Issue;
};

/**
 * Writes one JSON line: console.info for `ok`, console.warn otherwise.
 * @param event the event; keys outside LogEvent are dropped.
 * Do not use it to log request or answer content.
 */
export function logEvent(event: LogEvent): void {
  const line = {
    route: event.route,
    outcome: event.outcome,
    status: event.status,
    attempts: event.attempts,
    ms: event.ms,
    missing: event.missing,
    issue: event.issue,
  };
  const text = JSON.stringify(line);
  if (event.outcome === 'ok') console.info(text);
  else console.warn(text);
}
