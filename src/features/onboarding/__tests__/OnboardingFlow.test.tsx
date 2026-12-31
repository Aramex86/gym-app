/* tests for OnboardingFlow — the loading state (effects do not run on the server).
   Step behaviour is covered by the step, flow and entity tests. */
import { renderToStaticMarkup as html } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { OnboardingFlow } from '../ui/OnboardingFlow';

describe('OnboardingFlow', () => {
  it('renders nothing while the draft loads', () => {
    // WHY: plan 07 step 7b - the flow reads ?step= through useSearchParams, so it needs a router.
    expect(
      html(
        <MemoryRouter initialEntries={['/onboarding?step=6']}>
          <OnboardingFlow />
        </MemoryRouter>,
      ),
    ).toBe('');
  });
});
