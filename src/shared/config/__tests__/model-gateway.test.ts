/** Layer: shared/config tests. Spec: plan step 3 checklist. */
import { describe, expect, it } from 'vitest';
import * as contract from '../model-gateway.js';
import { checkAnswerSchema, checkRequestSchema, ERROR_KINDS, ERROR_STATUS, errorAnswerSchema } from '../model-gateway.js';

describe('model-gateway contract', () => {
  it('errorAnswerSchema accepts each server kind', () => {
    for (const kind of ERROR_KINDS.filter((k) => k !== 'network')) {
      expect(errorAnswerSchema.parse({ error: kind }).ok).toBe(true);
      expect(ERROR_STATUS[kind]).toBeGreaterThanOrEqual(400);
    }
  });

  it('errorAnswerSchema rejects network and unknown kinds', () => {
    expect(errorAnswerSchema.parse({ error: 'network' }).ok).toBe(false);
    expect(errorAnswerSchema.parse({ error: 'oops' }).ok).toBe(false);
  });

  it('checkRequestSchema accepts only an empty object', () => {
    expect(checkRequestSchema.parse({}).ok).toBe(true);
    expect(checkRequestSchema.parse({ a: 1 }).ok).toBe(false);
  });

  it('checkAnswerSchema rejects ok:false', () => {
    expect(checkAnswerSchema.parse({ ok: true }).ok).toBe(true);
    expect(checkAnswerSchema.parse({ ok: false }).ok).toBe(false);
  });

  it('keeps the limits', () => {
    expect(contract.MAX_BODY_BYTES).toBe(65536);
    expect(contract.MODEL_TIME_LIMIT_MS).toBe(60000);
  });

  it('exports no string starting with VITE_', () => {
    const values: unknown[] = Object.values(contract);
    const strings = values.filter((v): v is string => typeof v === 'string');
    expect(strings.some((v) => v.startsWith('VITE_'))).toBe(false);
  });
});
