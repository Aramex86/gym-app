/* tests for GoalStep — nothing chosen vs chosen. */
import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { GoalStep } from '../ui/GoalStep';

const noop = () => {};

describe('GoalStep', () => {
  it('with no choice: 4 cards, none pressed, next disabled, no back, "1 из 6"', () => {
    const markup = html(<GoalStep value={null} onChange={noop} onNext={noop} />);
    expect(markup.match(/aria-pressed="/g)).toHaveLength(4);
    expect(markup).not.toContain('aria-pressed="true"');
    expect(markup).toMatch(/<button[^>]*disabled[^>]*>Дальше/);
    expect(markup).not.toContain('aria-label="Назад"');
    expect(markup).toContain('1 из 6');
  });

  it('with a choice: exactly one card pressed, next enabled', () => {
    const markup = html(<GoalStep value="mass" onChange={noop} onNext={noop} />);
    expect(markup.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(markup).not.toMatch(/<button[^>]*disabled/);
  });
});
