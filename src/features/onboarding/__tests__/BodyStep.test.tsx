/* tests for BodyStep — header, rulers, age, next button. */
import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BodyStep } from '../ui/BodyStep';

const noop = () => {};

describe('BodyStep', () => {
  const markup = html(<BodyStep heightCm={182} weightKg={84} age={35} onChange={noop} onBack={noop} onNext={noop} />);

  it('shows the step, the back button and the age', () => {
    expect(markup).toContain('2 из 6');
    expect(markup).toContain('aria-label="Назад"');
    expect(markup).toContain('>35<');
  });

  it('has a range input for height and for weight', () => {
    expect(markup).toMatch(/min="140"[^>]*max="220"|max="220"[^>]*min="140"/);
    expect(markup).toMatch(/min="40"[^>]*max="160"|max="160"[^>]*min="40"/);
  });

  it('does not disable "Дальше"', () => {
    expect(markup).not.toMatch(/<button[^>]*disabled[^>]*>Дальше/);
  });
});
