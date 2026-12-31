import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { WorkoutHero } from '../index';

const noop = () => undefined;

describe('features/today WorkoutHero', () => {
  it('shows the label it is given', () => {
    const start = html(<WorkoutHero title="Грудь и спина" details="6 упражнений" action={{ label: 'Начать тренировку', onPress: noop }} />);
    expect(start.match(/<button/g)).toHaveLength(1);
    expect(start).toContain('Начать тренировку');
    expect(html(<WorkoutHero title="Грудь и спина" details="6 упражнений" action={{ label: 'Продолжить тренировку', onPress: noop }} />)).toContain('Продолжить тренировку');
  });

  it('has no button when action is absent or null', () => {
    expect(html(<WorkoutHero title="Отдых" details="Завтра ноги" />)).not.toContain('<button');
    expect(html(<WorkoutHero title="Отдых" details="Завтра ноги" action={null} />)).not.toContain('<button');
  });
});
