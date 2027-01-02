/** Layer: api tests. Covers api/_lib/log.ts (logEvent). */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { logEvent } from '../_lib/log.js';
import type { LogEvent } from '../_lib/log.js';
import { USER_TEXT_MARK } from './fixtures.js';

describe('logEvent', () => {
  afterEach(() => vi.restoreAllMocks());

  it('drops keys outside the 7 allowed', () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    logEvent({ route: '/api/x', outcome: 'ok', status: 200, body: USER_TEXT_MARK } as LogEvent);
    expect(info).toHaveBeenCalledTimes(1);
    expect(String(info.mock.calls[0][0])).not.toContain(USER_TEXT_MARK);
  });

  it('prints the 7 allowed keys with warn on errors', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const issue = { path: 'a', message: 'b' } as unknown as LogEvent['issue'];
    logEvent({ route: '/r', outcome: 'server', status: 500, attempts: 2, ms: 5, missing: ['X'], issue });
    const parsed = JSON.parse(String(warn.mock.calls[0][0])) as Record<string, unknown>;
    expect(Object.keys(parsed).sort()).toEqual([
      'attempts',
      'issue',
      'missing',
      'ms',
      'outcome',
      'route',
      'status',
    ]);
  });
});
