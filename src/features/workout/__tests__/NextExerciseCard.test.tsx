import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { NextExerciseCard } from '../ui/NextExerciseCard';

const card = (main: boolean) => html(<NextExerciseCard name="Тяга верхнего блока" main={main} onOpen={() => {}} />);
const cls = (m: string) => /<button[^>]*class="([^"]*)"/.exec(m)?.[1];

describe('NextExerciseCard', () => {
  it('contains the caption and the name', () => {
    const m = card(false);
    expect(m).toContain('Следующее упражнение');
    expect(m).toContain('Тяга верхнего блока');
    expect(m).toContain('type="button"');
  });

  it('uses a different class for main', () => {
    expect(cls(card(true))).not.toBe(cls(card(false)));
  });
});
