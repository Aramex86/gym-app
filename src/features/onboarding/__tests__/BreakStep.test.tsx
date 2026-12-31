/* tests for BreakStep — months text, one pressed experience, one explanation. */
import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BreakStep } from '../ui/BreakStep';

const noop = () => {};
const INTERMEDIATE = 'Ходил регулярно, знаю основные упражнения.';
const BEGINNER = 'Почти не ходил, упражнения знаю плохо.';
const ADVANCED = 'Тренировался годами, уверенно работаю со свободным весом.';

describe('BreakStep', () => {
  it('shows the step and the spoken months', () => {
    const markup = html(<BreakStep breakMonths={6} experience="intermediate" onChange={noop} onBack={noop} onNext={noop} />);
    expect(markup).toContain('3 из 6');
    expect(markup).toContain('aria-valuetext="6 месяцев"');
  });

  it('presses one option and shows only its explanation', () => {
    const markup = html(<BreakStep breakMonths={6} experience="intermediate" onChange={noop} onBack={noop} onNext={noop} />);
    expect(markup.match(/aria-pressed="true"[^>]*>Средний</g)).toHaveLength(1);
    expect(markup.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(markup).toContain(INTERMEDIATE);
    expect(markup).not.toContain(BEGINNER);
    expect(markup).not.toContain(ADVANCED);
  });

  it('shows the advanced explanation for advanced', () => {
    const markup = html(<BreakStep breakMonths={6} experience="advanced" onChange={noop} onBack={noop} onNext={noop} />);
    expect(markup).toContain(ADVANCED);
  });
});
