/** Layer: api/_lib (server only). Scripted provider for tests of later steps; calls nobody. */
import type { ModelProvider, ProviderResult } from './provider.js';

/** A string is an ok answer; 'hang' waits for abort, then times out. */
export type FakeStep = string | ProviderResult | 'hang';

/**
 * Step i answers the i-th call; the last step repeats.
 * @param steps non-empty script. `calls` counts calls made.
 * Do not use in production code.
 */
export function createFakeProvider(
  steps: readonly FakeStep[],
): ModelProvider & { readonly calls: number } {
  let calls = 0;
  return {
    get calls() {
      return calls;
    },
    async complete({ signal }) {
      const step = steps[Math.min(calls, steps.length - 1)];
      calls += 1;
      if (step === 'hang') {
        await new Promise<void>((resolve) => {
          if (signal.aborted) resolve();
          else signal.addEventListener('abort', () => resolve(), { once: true });
        });
        return { ok: false, kind: 'timeout' };
      }
      return typeof step === 'string' ? { ok: true, text: step } : step;
    },
  };
}
