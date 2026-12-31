/* tests for features/plan/ui/ExerciseRow — name and load text. */
import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ExerciseRow } from '../ui/ExerciseRow';

describe('ExerciseRow', () => {
  it('shows the name and the weight with sets and reps', () => {
    const markup = html(<ExerciseRow name="Жим штанги лёжа" weightKg={37.5} sets={4} reps={8} />);
    expect(markup).toContain('Жим штанги лёжа');
    expect(markup).toContain('37,5 кг, 4 × 8');
  });

  it('reads "Свой вес" for a null weight', () => {
    expect(html(<ExerciseRow name="Отжимания" weightKg={null} sets={4} reps={10} />)).toContain('Свой вес, 4 × 10');
  });
});
