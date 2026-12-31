/* tests for features/onboarding/model/summary — card order, texts and the four "Беречь" cases. */
import { describe, expect, it } from 'vitest';
import { EMPTY_DRAFT, type OnboardingDraft } from '@entities/profile';
import { summaryCards } from '../model/summary';

const DRAFT: OnboardingDraft = {
  ...EMPTY_DRAFT,
  step: 6,
  goal: 'mass',
  heightCm: 182,
  weightKg: 84,
  age: 35,
  breakMonths: 8,
  experience: 'intermediate',
  days: ['mon', 'wed', 'fri'],
  minutes: 60,
  equipment: ['barbell'],
};
const protect = (patch: Partial<OnboardingDraft>) => summaryCards({ ...DRAFT, ...patch })[4];

describe('summaryCards', () => {
  it('gives five cards in order with the step each opens', () => {
    const cards = summaryCards(DRAFT);
    expect(cards.map((c) => c.label)).toEqual(['Цель', 'Параметры', 'Перерыв', 'Дни', 'Беречь']);
    expect(cards.map((c) => c.step)).toEqual([1, 2, 3, 4, 5]);
    expect(cards.map((c) => c.tone)).toEqual(['holo', 'surface', 'surface', 'surface', 'surface']);
  });

  it('fills values and details from the draft', () => {
    const [goal, params, pause, days] = summaryCards(DRAFT);
    expect(goal.value).toBe('Набрать массу');
    expect(params).toMatchObject({ value: '182 см, 84 кг', detail: '35 лет' });
    expect(pause).toMatchObject({ value: '8 месяцев', detail: 'Опыт средний' });
    expect(days).toMatchObject({ value: 'Пн, Ср, Пт', detail: 'По 60 минут' });
  });

  it('shows "Беречь" for shoulders only', () => {
    expect(protect({ soreAreas: ['shoulders'] })).toMatchObject({ value: 'Плечи', detail: 'Без жима вверх' });
  });

  it('shows "Беречь" for other areas in option order', () => {
    expect(protect({ soreAreas: ['knees', 'back'] })).toMatchObject({
      value: 'Спина, Колени',
      detail: 'Без нагрузки на эти зоны',
    });
    expect(protect({ soreAreas: ['shoulders', 'neck'] }).detail).toBe('Без нагрузки на эти зоны');
  });

  it('shows "Беречь" with a confirmed doctor answer and no areas, without naming the condition', () => {
    const card = protect({ doctorFlags: ['heart'], doctorConfirmed: true });
    expect(card).toMatchObject({ value: 'Ничего', detail: 'Врач разрешил нагрузку' });
    expect(JSON.stringify(card)).not.toContain('Сердце');
  });

  it('shows "Беречь" with nothing to protect', () => {
    expect(protect({})).toMatchObject({ value: 'Ничего', detail: 'Ограничений нет' });
  });
});
