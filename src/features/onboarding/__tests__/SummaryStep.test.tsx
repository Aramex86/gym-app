/* tests for SummaryStep — five cards, the finish button, the hidden model line. */
import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { EMPTY_DRAFT, type OnboardingDraft } from '@entities/profile';
import { SummaryStep } from '../ui/SummaryStep';

const noop = () => {};
const DRAFT: OnboardingDraft = { ...EMPTY_DRAFT, step: 6, goal: 'mass', days: ['mon'], equipment: ['barbell'] };
const render = (saving: boolean, error?: string) =>
  html(<SummaryStep draft={DRAFT} saving={saving} onOpenStep={noop} onBack={noop} onFinish={noop} error={error} />);
const finishButton = (markup: string) => markup.match(/<button[^>]*>Составить план<\/button>/)?.[0] ?? '';

describe('SummaryStep', () => {
  it('shows the step and the five cards in order', () => {
    const markup = render(false);
    expect(markup).toContain('6 из 6');
    const positions = ['Цель', 'Параметры', 'Перерыв', 'Дни', 'Беречь'].map((l) => markup.indexOf(`aria-label="${l}:`));
    expect(positions.every((p) => p > 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it('enables the finish button, and disables it while saving', () => {
    expect(finishButton(render(false))).not.toContain('disabled');
    expect(finishButton(render(true))).toContain('disabled');
  });

  it('does not show the model line', () => {
    expect(render(false)).not.toContain('Ответы уйдут в ИИ');
  });

  it('shows the error line when given', () => {
    const markup = render(false, 'Ответ не сохранился. Попробуй ещё раз.');
    expect(markup).toContain('role="alert"');
    expect(markup).toContain('Ответ не сохранился');
  });
});
