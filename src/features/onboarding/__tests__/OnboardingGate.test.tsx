/* tests for OnboardingGate — the wait state hides the screen (no flash before a redirect). */
import { renderToStaticMarkup as html } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { OnboardingGate } from '../ui/OnboardingGate';

describe('OnboardingGate', () => {
  it('does not show the children while the profile is read', () => {
    const markup = html(
      <MemoryRouter>
        <OnboardingGate>
          <span>x</span>
        </OnboardingGate>
      </MemoryRouter>,
    );
    expect(markup).not.toContain('x');
  });
});
