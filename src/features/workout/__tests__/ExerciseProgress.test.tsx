import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ExerciseProgress } from '../ui/ExerciseProgress';

describe('ExerciseProgress', () => {
  const segments = [
    { state: 'done', share: 1 },
    { state: 'current', share: 0.5 },
    { state: 'todo', share: 0 },
    { state: 'todo', share: 0 },
    { state: 'todo', share: 0 },
    { state: 'todo', share: 0 },
  ] as const;
  const m = html(<ExerciseProgress segments={segments} label="Упражнение 2 из 6" />);

  it('renders 6 segments with the label', () => {
    expect(m).toContain('role="img"');
    expect(m).toContain('aria-label="Упражнение 2 из 6"');
    expect(m.match(/<div class="[^"]*seg/g)).toHaveLength(6);
  });

  it('fills the current segment by its share', () => {
    expect(m).toContain('width:50%');
    expect(m.match(/width:/g)).toHaveLength(1);
  });
});
