import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ratingWord } from '../config/ratingScale';
import { secondsLeft } from '../config/rest';
import { stepValue } from '../config/step';
import { ActiveSet, SetRow } from '../index';

describe('features/workout', () => {
  it('steps a weight and stops at the limits', () => {
    expect(stepValue(42.5, 2.5, 1, 0, 500)).toBe(45);
    expect(stepValue(0.3, 0.1, -1, 0, 500)).toBe(0.2);
    expect(stepValue(1, 2.5, -1, 0, 500)).toBe(0);
    expect(stepValue(499, 2.5, 1, 0, 500)).toBe(500);
  });

  it('counts the rest from the end time, also after a long pause', () => {
    expect(secondsLeft(100_000, 10_000)).toBe(90);
    expect(secondsLeft(100_000, 99_001)).toBe(1);
    expect(secondsLeft(100_000, 900_000)).toBe(0);
  });

  it('shows the rating as a word, not only as a colour', () => {
    expect(ratingWord(4)).toBe('Тяжело');
    expect(html(<SetRow number={1} weight={42.5} reps={8} rating={4} />)).toMatch(/42,5 кг × 8.*Тяжело/s);
  });

  it('a set with own weight reads "Свой вес × reps"', () => {
    const markup = html(<SetRow number={1} weight={null} reps={8} rating={2} />);
    expect(markup).toContain('Свой вес');
    expect(markup.replace(/<!-- -->/g, '')).toContain('Свой вес × 8');
    expect(markup).toContain('Легко');
  });

  it('a coming set cannot be edited', () => {
    expect(html(<SetRow number={2} weight={45} reps={8} onEdit={() => undefined} />)).not.toContain('<button');
  });

  it('ActiveSet shows the planned values', () => {
    const markup = html(
      <ActiveSet value={{ weight: 102.5, reps: 8, rating: 3 }} weightStep={2.5} onChange={() => undefined} onDone={() => undefined} />,
    );
    expect(markup).toContain('102,5');
    expect(markup).toContain('Нормально');
  });

  it('ActiveSet with own weight has no weight field, reps stay', () => {
    const markup = html(
      <ActiveSet value={{ weight: null, reps: 8, rating: 3 }} weightStep={2.5} onChange={() => undefined} onDone={() => undefined} />,
    );
    expect(markup).not.toContain('Меньше вес');
    expect(markup).toContain('Меньше повторов');
  });

  it('ActiveSet submitLabel replaces the default button text', () => {
    const markup = html(
      <ActiveSet
        value={{ weight: 45, reps: 8, rating: 3 }}
        weightStep={2.5}
        onChange={() => undefined}
        onDone={() => undefined}
        submitLabel="Сохранить"
      />,
    );
    expect(markup).toContain('Сохранить');
    expect(markup).not.toContain('Подход готов');
  });
});
