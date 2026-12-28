import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DishCard } from '../index';

describe('features/nutrition DishCard', () => {
  it('rounds protein to whole grams', () => {
    expect(html(<DishCard name="Курица" portion="130 г" proteinGrams={43.6} />)).toContain('44');
  });
});
