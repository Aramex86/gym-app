import type { ReactNode } from 'react';
import { renderToStaticMarkup as html } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AppRouter } from '../router';

/* The gate reads IndexedDB and shows nothing while it waits (plan 05, step 12), so a static render
   of a main screen would be empty. Here it passes its children through; the gate has its own tests. */
vi.mock('@features/onboarding', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@features/onboarding')>()),
  OnboardingGate: ({ children }: { children: ReactNode }) => children,
  OnboardingFlow: () => <div data-testid="onboarding-flow" />,
}));

const render = (path: string) =>
  html(
    <MemoryRouter initialEntries={[path]}>
      <AppRouter />
    </MemoryRouter>,
  );

/* The titles are the acceptance text of the task, so they are written out here as literals:
   a page renamed by mistake must fail this test, not follow it silently. */
const TITLES: [path: string, title: string][] = [
  ['/', 'Сегодня'],
  ['/plan', 'План'],
  ['/progress', 'Прогресс'],
  ['/food', 'Питание'],
  ['/profile', 'Профиль'],
  // WHY: plan step 17 - /workout and /review are not listed: both screens read the phone first and render
  // nothing in a static render, and their title is now the exercise name / "Новые веса".
];

describe('src/pages routes', () => {
  it('opens every address with its Russian title', () => {
    for (const [path, title] of TITLES) expect(render(path), path).toContain(`>${title}</h1>`);
  });

  it('opens /workout and /review without the fallback', () => {
    for (const path of ['/workout', '/review']) {
      expect(render(path), path).toContain('<main');
      expect(render(path), path).not.toContain('Такой страницы нет');
    }
  });

  it('opens /onboarding on OnboardingFlow', () => {
    // WHY: OnboardingFlow is mocked with a marker, so the page must really render it.
    expect(render('/onboarding')).toContain('data-testid="onboarding-flow"');
    expect(render('/onboarding')).not.toContain('Такой страницы нет');
  });

  it('keeps the design-system page', () => {
    expect(render('/design-system')).toContain('Дизайн-система');
  });

  it('shows the bottom menu on the four main screens only', () => {
    for (const path of ['/', '/plan', '/progress', '/food'])
      expect(render(path), path).toContain('aria-label="Разделы"');
    for (const path of ['/profile', '/onboarding', '/workout', '/review'])
      expect(render(path), path).not.toContain('aria-label="Разделы"');
  });

  it('shows the profile button in the top row of the main screens', () => {
    for (const path of ['/', '/plan', '/progress', '/food'])
      expect(render(path), path).toMatch(/aria-label="Профиль"[^>]*href="\/profile"/);
  });

  it('marks exactly one menu item as the current screen', () => {
    const markup = render('/plan');
    expect(markup.match(/aria-current="page"/g)).toHaveLength(1);
    expect(markup).toMatch(/aria-current="page"[^>]*href="\/plan"/);
  });

  it('sends an unknown address to the fallback, not to a main screen', () => {
    const markup = render('/nope');
    expect(markup).toContain('Такой страницы нет');
    expect(markup).toContain('href="/"');
    expect(markup).not.toContain('aria-label="Разделы"');
  });
});
