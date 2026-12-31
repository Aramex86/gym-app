/* tests for StepLayout — static markup of its states. */
import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { StepLayout } from '../ui/StepLayout';

const base = { step: 2, total: 6, title: 'T', hint: 'H', nextLabel: 'Дальше', onNext: () => {} };

describe('StepLayout', () => {
  it('shows the back button only when onBack is given', () => {
    expect(html(<StepLayout {...base} onBack={() => {}} />)).toContain('aria-label="Назад"');
    expect(html(<StepLayout {...base} />)).not.toContain('aria-label="Назад"');
  });

  it('disables the next button', () => {
    expect(html(<StepLayout {...base} nextDisabled />)).toMatch(/<button[^>]*disabled/);
    expect(html(<StepLayout {...base} />)).not.toMatch(/<button[^>]*disabled/);
  });

  it('renders the error as an alert only when given', () => {
    expect(html(<StepLayout {...base} error="x" />)).toMatch(/role="alert"[^>]*>x</);
    expect(html(<StepLayout {...base} />)).not.toContain('role="alert"');
  });
});
