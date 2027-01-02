/** Layer: api tests. Covers api/_lib/env.ts (readServerEnv). */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readServerEnv } from '../_lib/env.js';
import { TEST_CODE, TEST_KEY } from './fixtures.js';

function base(): void {
  vi.stubEnv('LLM_MODE', '');
  vi.stubEnv('APP_ACCESS_CODE', TEST_CODE);
  vi.stubEnv('LLM_API_KEY', '');
  vi.stubEnv('LLM_MODEL', '');
}

describe('readServerEnv', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('fake mode without key is ok', () => {
    base();
    vi.stubEnv('LLM_MODE', 'fake');
    expect(readServerEnv(true).ok).toBe(true);
  });

  it('live + needsModel without key lists key and model', () => {
    base();
    const r = readServerEnv(true);
    expect(r).toEqual({ ok: false, missing: ['LLM_API_KEY', 'LLM_MODEL'] });
  });

  it('live without needsModel and without key is ok', () => {
    base();
    expect(readServerEnv(false).ok).toBe(true);
  });

  it('unset access code is missing', () => {
    base();
    vi.stubEnv('APP_ACCESS_CODE', '');
    const r = readServerEnv(false);
    expect(r.ok === false && r.missing).toContain('APP_ACCESS_CODE');
  });

  it('unknown mode is missing', () => {
    base();
    vi.stubEnv('LLM_MODE', 'banana');
    const r = readServerEnv(false);
    expect(r.ok === false && r.missing).toContain('LLM_MODE');
  });

  it('never leaks the key value', () => {
    base();
    vi.stubEnv('LLM_API_KEY', TEST_KEY);
    const r = readServerEnv(true);
    expect(r.ok).toBe(false);
    expect(JSON.stringify(r)).not.toContain(TEST_KEY);
  });
});
