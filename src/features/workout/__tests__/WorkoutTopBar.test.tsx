import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { WorkoutTopBar } from '../ui/WorkoutTopBar';

const noop = () => {};
const bar = (minutes: string | null, pain: boolean) =>
  html(<WorkoutTopBar title="Грудь и спина" minutes={minutes} pain={pain} onBack={noop} onPain={noop} />);

describe('WorkoutTopBar', () => {
  it('shows back, title, minutes and an unpressed pain button', () => {
    const m = bar('18 минут', false);
    expect(m).toContain('aria-label="Назад"');
    expect(m).toContain('Грудь и спина');
    expect(m).toContain('18 минут');
    expect(m).toContain('aria-pressed="false"');
  });

  it('hides the minutes line when minutes is null', () => {
    expect(bar(null, false)).not.toContain('минут');
  });

  it('marks pain as pressed', () => {
    expect(bar('18 минут', true)).toContain('aria-pressed="true"');
  });
});
