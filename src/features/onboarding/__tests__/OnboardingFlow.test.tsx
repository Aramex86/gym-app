/* tests for OnboardingFlow — summary finish path with and without model-plan flow. */
import type { ComponentType } from 'react';
import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { ModelPlanSource } from '@entities/plan';
import { EMPTY_DRAFT, type OnboardingDraft, type Profile } from '@entities/profile';
import { ONBOARDING_COPY } from '../config/copy';

const hookState = vi.hoisted(() => ({ cursor: 0, slots: [] as unknown[] }));
const draftApi = vi.hoisted(() => ({
  state: { status: 'loading' } as
    | { status: 'loading' }
    | { status: 'load-error' }
    | { status: 'ready'; draft: OnboardingDraft; saveError: boolean },
  answer: vi.fn(),
  go: vi.fn(async () => undefined),
}));
const summaryState = vi.hoisted(() => ({ props: null as null | Record<string, unknown> }));
const modelState = vi.hoisted(() => ({ props: null as null | Record<string, unknown> }));
const finishOnboardingMock = vi.hoisted(() => vi.fn());
const modelPlanSourceMock = vi.hoisted(() => vi.fn());
const NavigateStub = vi.hoisted(
  () =>
    ({ to }: { to: string }) => <section data-nav={to}>NAVIGATE</section>,
);

vi.mock('react', async (original) => {
  const actual = await original<typeof import('react')>();
  return {
    ...actual,
    useState: <T,>(initial: T): [T, (value: T | ((prev: T) => T)) => void] => {
      const index = hookState.cursor;
      if (hookState.slots[index] === undefined) hookState.slots[index] = initial;
      hookState.cursor += 1;
      return [
        hookState.slots[index] as T,
        (value) => {
          const prev = hookState.slots[index] as T;
          hookState.slots[index] = typeof value === 'function' ? (value as (prev: T) => T)(prev) : value;
        },
      ];
    },
    useEffect: () => undefined,
  };
});
vi.mock('react-router-dom', async (original) => ({
  ...(await original<typeof import('react-router-dom')>()),
  Navigate: NavigateStub,
  useSearchParams: () => [new URLSearchParams(), vi.fn()],
}));
vi.mock('../model/useOnboardingDraft', () => ({ useOnboardingDraft: () => draftApi }));
vi.mock('../model/finish', () => ({
  finishOnboarding: (...args: unknown[]) => finishOnboardingMock(...args),
  modelPlanSource: (...args: unknown[]) => modelPlanSourceMock(...args),
}));
vi.mock('../ui/SummaryStep', () => ({
  SummaryStep: (props: Record<string, unknown>) => {
    summaryState.props = props;
    return <section>SUMMARY</section>;
  },
}));

const { OnboardingFlow } = await import('../ui/OnboardingFlow');

const DRAFT: OnboardingDraft = { ...EMPTY_DRAFT, step: 6, goal: 'mass', days: ['mon'], equipment: ['barbell'] };
const PROFILE: Profile = {
  schemaVersion: 2,
  goal: 'mass',
  heightCm: 170,
  weightKg: 70,
  age: 30,
  experience: 'beginner',
  breakMonths: 3,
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
  doctorConfirmed: false,
  healthDetails: '',
};
const SOURCE: ModelPlanSource = {
  profile: PROFILE,
  basis: { soreAreas: [], doctorFlags: [], doctorConfirmed: false, healthDetails: '' },
  hasCurrentPlan: true,
  save: vi.fn(async () => undefined),
  fallback: vi.fn(async () => true),
};

const resetHooks = (keepState = false) => {
  hookState.cursor = 0;
  if (!keepState) hookState.slots = [];
};
const renderFlow = (props?: { ModelPlan?: ComponentType<{ source: ModelPlanSource; onDone(): void; onCancel(): void }> }) => {
  resetHooks();
  return html(<OnboardingFlow {...(props ?? {})} />);
};
const rerenderFlow = (
  props?: { ModelPlan?: ComponentType<{ source: ModelPlanSource; onDone(): void; onCancel(): void }> },
) => {
  resetHooks(true);
  return html(<OnboardingFlow {...(props ?? {})} />);
};
const flush = async () => {
  await Promise.resolve();
  await Promise.resolve();
};
const summaryProps = <T extends Record<string, unknown>>() => summaryState.props as T;

describe('OnboardingFlow', () => {
  it('renders nothing while the draft loads', () => {
    draftApi.state = { status: 'loading' };
    resetHooks();
    expect(OnboardingFlow({})).toBeNull();
  });

  it('with ModelPlan: asks for source, renders model flow, cancel goes back, done navigates', async () => {
    const ModelPlanStub = vi.fn((props: { source: ModelPlanSource; onDone(): void; onCancel(): void }) => {
      modelState.props = props as unknown as Record<string, unknown>;
      return <section>MODEL</section>;
    });
    draftApi.state = { status: 'ready', draft: DRAFT, saveError: false };
    modelPlanSourceMock.mockResolvedValueOnce(SOURCE).mockResolvedValueOnce(SOURCE);
    finishOnboardingMock.mockReset();

    expect(renderFlow({ ModelPlan: ModelPlanStub })).toContain('SUMMARY');
    await (summaryProps<{ onFinish(): Promise<void> }>().onFinish());
    const asking = rerenderFlow({ ModelPlan: ModelPlanStub });
    expect(modelPlanSourceMock).toHaveBeenCalledWith(DRAFT);
    expect(asking).toContain('MODEL');
    (modelState.props as { onCancel(): void }).onCancel();
    const back = rerenderFlow({ ModelPlan: ModelPlanStub });
    expect(back).toContain('SUMMARY');
    await (summaryProps<{ onFinish(): Promise<void> }>().onFinish());
    rerenderFlow({ ModelPlan: ModelPlanStub });
    (modelState.props as { onDone(): void }).onDone();
    const done = rerenderFlow({ ModelPlan: ModelPlanStub });
    expect(done).toContain('data-nav="/plan"');
    expect(finishOnboardingMock).not.toHaveBeenCalled();
  });

  it('with ModelPlan: source build failure shows plan save error on summary', async () => {
    const ModelPlanStub = vi.fn((props: { source: ModelPlanSource; onDone(): void; onCancel(): void }) => {
      modelState.props = props as unknown as Record<string, unknown>;
      return <section>MODEL</section>;
    });
    draftApi.state = { status: 'ready', draft: DRAFT, saveError: false };
    modelPlanSourceMock.mockResolvedValueOnce(null);

    renderFlow({ ModelPlan: ModelPlanStub });
    await (summaryProps<{ onFinish(): Promise<void> }>().onFinish());
    rerenderFlow({ ModelPlan: ModelPlanStub });
    expect(summaryProps<{ error: string }>().error).toBe(ONBOARDING_COPY.planSaveError);
  });

  it('without ModelPlan: uses finishOnboarding and navigates after save', async () => {
    draftApi.state = { status: 'ready', draft: DRAFT, saveError: false };
    finishOnboardingMock.mockResolvedValueOnce('saved');
    modelPlanSourceMock.mockReset();

    expect(renderFlow()).toContain('SUMMARY');
    await (summaryProps<{ onFinish(): Promise<void> }>().onFinish());
    await flush();
    expect(finishOnboardingMock).toHaveBeenCalledWith(DRAFT);
    const done = rerenderFlow();
    expect(done).toContain('data-nav="/plan"');
  });
});
