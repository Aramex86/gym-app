import { renderToStaticMarkup as html } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AppRouter } from '../router';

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
  ['/onboarding', 'Онбординг'],
  ['/workout', 'Тренировка'],
  ['/review', 'Разбор тренировки'],
];

describe('src/pages routes', () => {
  it('opens every address with its Russian title', () => {
    for (const [path, title] of TITLES) expect(render(path), path).toContain(`>${title}</h1>`);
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
