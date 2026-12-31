/* tests for OnboardingFlow — the loading state (effects do not run on the server).
   Step behaviour is covered by the step, flow and entity tests. */
import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { OnboardingFlow } from '../ui/OnboardingFlow';

describe('OnboardingFlow', () => {
  it('renders nothing while the draft loads', () => {
    expect(html(<OnboardingFlow />)).toBe('');
  });
});
