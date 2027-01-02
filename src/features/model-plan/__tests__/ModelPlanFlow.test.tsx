/* features/model-plan/__tests__/ModelPlanFlow — FSAA features layer tests for phase routing in ModelPlanFlow.
   Verifies per-phase rendering and terminal callbacks for model-plan UI. */

import type { ReactElement, ReactNode } from 'react';
import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { ModelPlanSource, PlanContent } from '@entities/plan';
import { PROFILE_SCHEMA_VERSION, type Profile } from '@entities/profile';
import type { ModelPlanResult } from '../model/useModelPlan';

const profile = (overrides: Partial<Profile> = {}): Profile => ({
  schemaVersion: PROFILE_SCHEMA_VERSION,
  goal: 'mass',
  heightCm: 180,
  weightKg: 80,
  age: 30,
  experience: 'beginner',
  breakMonths: 0,
  days: ['mon'],
  minutes: 60,
  equipment: ['barbell'],
  soreAreas: [],
  medical: {
    heart: false,
    bloodPressure: false,
    surgery: false,
    freshInjury: false,
    diabetes: false,
    kidney: false,
    stomach: false,
  },
  doctorConfirmed: true,
  healthDetails: '',
  ...overrides,
});

const ready: Extract<PlanContent, { status: 'ready' }> = {
  status: 'ready',
  startDate: '2027-01-01',
  explanation: 'Это объяснение от модели.',
  weeks: [
    {
      week: 1,
      intro: true,
      days: [{ weekDay: 'mon', title: 'День 1', exercises: [{ exerciseId: 'barbell-bench-press', name: 'Жим лёжа', weightKg: 40, sets: 4, reps: 8, repRange: { min: 8, max: 10 } }] }],
    },
    { week: 2, intro: true, days: [] },
    { week: 3, intro: false, days: [] },
    { week: 4, intro: false, days: [] },
  ],
};

const source = (save = vi.fn(async () => undefined)): ModelPlanSource => ({
  profile: profile(),
  basis: { soreAreas: [], doctorFlags: [], doctorConfirmed: true, healthDetails: '' },
  hasCurrentPlan: true,
  save,
  fallback: vi.fn(async () => true),
});

const actions = () => ({
  retry: vi.fn(async () => undefined),
  cancel: vi.fn(),
  accept: vi.fn(async () => undefined),
  decline: vi.fn(async () => undefined),
  submitCode: vi.fn(async () => undefined),
});

let mocked: ModelPlanResult = { phase: 'waiting', ...actions() };
vi.mock('../model/useModelPlan', () => ({ useModelPlan: () => mocked }));

const { ModelPlanFlow } = await import('../ui/ModelPlanFlow');

const view = (state: ModelPlanResult, options?: { source?: ModelPlanSource; onDone?: () => void; onCancel?: () => void }) => {
  mocked = state;
  const preview = vi.fn((content: Extract<PlanContent, { status: 'ready' }>) => <div>preview:{content.startDate}</div>);
  const onDone = options?.onDone ?? vi.fn();
  const onCancel = options?.onCancel ?? vi.fn();
  const markup = html(<ModelPlanFlow source={options?.source ?? source()} preview={preview} onDone={onDone} onCancel={onCancel} />);
  return { markup, preview, onDone, onCancel };
};

const toText = (node: unknown): string => {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(toText).join('');
  if (typeof node !== 'object' || node === null) return '';
  const props = (node as ReactElement<{ children?: ReactNode }>).props;
  return toText(props?.children);
};

const findClick = (node: unknown, label: string): (() => void) | undefined => {
  if (Array.isArray(node)) return node.map((item) => findClick(item, label)).find((handler) => handler !== undefined);
  if (typeof node !== 'object' || node === null) return undefined;
  const element = node as ReactElement<{ children?: ReactNode; onClick?: () => void }>;
  if (typeof element.type === 'function') return findClick((element.type as (props: object) => unknown)(element.props), label);
  if (element.type === 'button' && toText(element.props.children).trim() === label && element.props.onClick) return element.props.onClick;
  return findClick(element.props.children, label);
};

describe('ModelPlanFlow', () => {
  it('need-code phase renders code dialog', () => {
    const state: ModelPlanResult = { phase: 'need-code', codeRejected: true, ...actions() };
    const { markup } = view(state);

    expect(markup).toContain('Код доступа');
    expect(markup).toContain('Код не подошёл. Введи ещё раз.');
    expect(markup).toContain('Продолжить');
  });

  it('waiting phase renders waiting text and cancel button', () => {
    const state: ModelPlanResult = { phase: 'waiting', ...actions() };
    const { markup } = view(state);

    expect(markup).toContain('Составляем план…');
    expect(markup).toContain('Отменить');
  });

  it('review phase renders explanation, preview and accept action', () => {
    const state: ModelPlanResult = { phase: 'review', preview: ready, ...actions() };
    const { markup, preview } = view(state);

    expect(markup).toContain('Это объяснение от модели.');
    expect(markup).toContain('Принять план');
    expect(markup).toContain('preview:2027-01-01');
    expect(preview).toHaveBeenCalledWith(ready);
  });

  it('saving phase disables accept button', () => {
    const state: ModelPlanResult = { phase: 'saving', preview: ready, ...actions() };
    const { markup } = view(state);

    expect(markup).toMatch(/Принять план<\/button>/);
    expect(markup).toMatch(/disabled=""/);
  });

  it('save-failed phase shows alert in review view', () => {
    const state: ModelPlanResult = { phase: 'save-failed', preview: ready, ...actions() };
    const { markup } = view(state);

    expect(markup).toContain('role="alert"');
    expect(markup).toContain('Не удалось сохранить план. Попробуй ещё раз.');
  });

  it('failed phase shows retry and no accept button', () => {
    const state: ModelPlanResult = { phase: 'failed', errorKind: 'network', ...actions() };
    const { markup } = view(state);

    expect(markup).toContain('Попробовать ещё раз');
    expect(markup).not.toContain('Принять план');
  });

  it('blocked phase shows blocked message and back button', () => {
    const state: ModelPlanResult = { phase: 'blocked', ...actions() };
    const { markup } = view(state);

    expect(markup).toContain('Сначала нужен ответ врача. Ничего не отправлено.');
    expect(markup).toContain('Назад');
  });

  it('done phase does not call onDone during render', () => {
    const onDone = vi.fn();
    const state: ModelPlanResult = { phase: 'done', ...actions() };

    const { markup } = view(state, { onDone });

    expect(markup).toBe('');
    expect(onDone).not.toHaveBeenCalled();
  });

  it('cancelled phase does not call onCancel during render', () => {
    const onCancel = vi.fn();
    const state: ModelPlanResult = { phase: 'cancelled', ...actions() };

    const { markup } = view(state, { onCancel });

    expect(markup).toBe('');
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('clicking waiting cancel calls onCancel and does not touch storage', () => {
    const onCancel = vi.fn();
    const save = vi.fn(async () => undefined);
    const state: ModelPlanResult = { phase: 'waiting', ...actions() };
    mocked = state;

    const element = ModelPlanFlow({ source: source(save), preview: () => null, onDone: vi.fn(), onCancel });
    const onClick = findClick(element, 'Отменить');

    expect(onClick).toBeDefined();
    onClick!();
    expect(state.cancel).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(save).not.toHaveBeenCalled();
  });
});
