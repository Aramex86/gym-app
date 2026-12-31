import { renderToStaticMarkup as html } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AppRouter } from '../router';

/* Unlike pages.test.tsx, the gate is NOT mocked here: while it reads the profile it renders
   nothing, so a main screen without <OnboardingGate> would show its title and fail this test. */
describe('main screens and the onboarding gate', () => {
  it.each(['/', '/plan', '/progress', '/food'])('%s shows no title while the profile is read', (path) => {
    const markup = html(
      <MemoryRouter initialEntries={[path]}>
        <AppRouter />
      </MemoryRouter>,
    );
    expect(markup).not.toContain('<h1');
  });
});
