import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { WorkoutHero } from '../index';

describe('features/today WorkoutHero', () => {
  it('has a start button on a training day and none on a rest day', () => {
    expect(html(<WorkoutHero title="Грудь и спина" details="6 упражнений" onStart={() => undefined} />)).toContain('Начать тренировку');
    expect(html(<WorkoutHero title="Отдых" details="Завтра ноги" />)).not.toContain('<button');
  });
});
