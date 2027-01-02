/* tests for features/plan/ui/PlanView — the board and the not-enough and error states. */
import type { ReactElement, ReactNode } from 'react';
import { renderToStaticMarkup as html } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { PlanDay, PlanWeek, PlanWeekNumber, StoredPlan } from '@entities/plan';
import type { Profile } from '@entities/profile';
import { EQUIPMENT_STEP_LINK } from '../config/copy';
import type { PlanScreenState } from '../model/view';

const navigate = vi.hoisted(() => vi.fn());
const hookState = vi.hoisted(() => ({ cursor: 0, slots: [] as unknown[] }));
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
  };
});
vi.mock('react-router-dom', async (original) => ({
  ...(await original<typeof import('react-router-dom')>()),
  useNavigate: () => navigate,
}));
vi.mock('@entities/profile', async (original) => ({
  ...(await original<typeof import('@entities/profile')>()),
  readProfile: vi.fn(),
}));
vi.mock('@entities/plan', async (original) => ({
  ...(await original<typeof import('@entities/plan')>()),
  readCurrentPlan: vi.fn(),
  savePlanVersion: vi.fn(),
}));

let mocked: PlanScreenState = { kind: 'loading' };
vi.mock('../model/usePlan', () => ({ usePlan: () => mocked }));

const { PlanBoard, PlanView } = await import('../ui/PlanView');
const { readProfile } = await import('@entities/profile');
const { readCurrentPlan, savePlanVersion } = await import('@entities/plan');
const readProfileMock = vi.mocked(readProfile);
const readCurrentPlanMock = vi.mocked(readCurrentPlan);
const savePlanVersionMock = vi.mocked(savePlanVersion);
const resetHooks = (keepState = false) => {
  hookState.cursor = 0;
  if (!keepState) hookState.slots = [];
};
type TreeProps = { children?: ReactNode; [key: string]: unknown };
type TreeElement = ReactElement<TreeProps>;

const day = (weekDay: PlanDay['weekDay'], title: string): PlanDay => ({
  weekDay,
  title,
  exercises: [{ exerciseId: `${weekDay}-1`, name: `Упражнение ${title}`, weightKg: 30, sets: 4, reps: 8, repRange: { min: 8, max: 12 } }],
});
const weeks = ([1, 2, 3, 4] as const).map(
  (n): PlanWeek => ({ week: n, intro: n <= 2, days: [day('mon', 'Первый день'), day('thu', 'Второй день')] }),
);
const PLAN: StoredPlan & { status: 'ready' } = {
  schemaVersion: 1,
  version: 1,
  createdOn: '2026-12-30',
  basis: { soreAreas: [], doctorFlags: [], doctorConfirmed: false, healthDetails: '' },
  status: 'ready',
  startDate: '2027-01-01',
  weeks,
};
const PROFILE: Profile = {
  schemaVersion: 2,
  goal: 'strength',
  heightCm: 180,
  weightKg: 80,
  age: 30,
  experience: 'intermediate',
  breakMonths: 2,
  days: ['mon', 'thu'],
  minutes: 60,
  equipment: [],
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
const board = (current: PlanWeekNumber) => {
  resetHooks();
  return html(
    <MemoryRouter>
      <PlanBoard plan={PLAN} current={current} />
    </MemoryRouter>,
  );
};
const textOf = (node: ReactNode): string => {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (typeof node === 'object' && 'props' in node) {
    const props = (node as TreeElement).props;
    return textOf(props.children);
  }
  return '';
};
const findNode = (node: ReactNode, test: (value: TreeElement) => boolean): TreeElement | undefined => {
  if (node === null || node === undefined || typeof node === 'boolean') return undefined;
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findNode(child, test);
      if (found !== undefined) return found;
    }
    return undefined;
  }
  if (typeof node !== 'object' || !('props' in node)) return undefined;
  const element = node as TreeElement;
  if (test(element)) return element;
  return findNode(element.props.children, test);
};
const renderInteractive = () => {
  resetHooks(true);
  return PlanView({ ModelPlan: ModelPlanStub });
};
const ModelPlanStub = vi.fn(
  (_props: { source: unknown; onDone(): void; onCancel(): void }) => <section>MODEL PLAN FLOW</section>,
);
const flush = async () => {
  await Promise.resolve();
  await Promise.resolve();
};
const nodeText = (element: TreeElement): string => textOf(element.props.children);
const nodeClick = (element: TreeElement | undefined): (() => void) | undefined => element?.props.onClick as (() => void) | undefined;

describe('PlanBoard', () => {
  it('before the start: week 1, intro subtitle, first card open', () => {
    const markup = board(1);
    expect(markup).toMatch(/aria-label="Неделя 1"[^>]*aria-pressed="true"/);
    expect(markup).toContain('Вводная неделя: лёгкие веса');
    expect(markup.match(/aria-expanded="true"/g)).toHaveLength(1);
    expect(markup.match(/aria-expanded="false"/g)).toHaveLength(1);
    expect(markup).toContain('aria-label="Неделя 3"');
  });

  it('week 3 current: its subtitle and pressed segment', () => {
    const markup = board(3);
    expect(markup).toContain('Сейчас неделя 3, обычные веса');
    expect(markup).toMatch(/aria-label="Неделя 3"[^>]*aria-pressed="true"/);
  });

  it('has no model-review button', () => {
    expect(board(1)).not.toContain('Пересмотреть план с моделью');
  });
});

describe('PlanView', () => {
  const view = () => {
    resetHooks();
    return html(
      <MemoryRouter>
        <PlanView />
      </MemoryRouter>,
    );
  };

  it('not-enough: the three texts and no week switch', () => {
    mocked = { kind: 'not-enough' };
    const markup = view();
    expect(markup).toContain('Не хватает упражнений');
    expect(markup).toContain('Добавь оборудование или проверь, что беречь.');
    expect(markup).toContain('Выбрать оборудование');
    expect(markup).not.toContain('aria-label="Недели"');
  });

  it('not-enough: pressing the button navigates to the equipment step', () => {
    mocked = { kind: 'not-enough' };
    resetHooks();
    navigate.mockClear();
    const button = findNode(renderInteractive(), (value) => value.props.onClick !== undefined && nodeText(value) === 'Выбрать оборудование');
    const onClick = nodeClick(button);
    expect(onClick).toBeTypeOf('function');
    onClick?.();
    expect(navigate).toHaveBeenCalledWith(EQUIPMENT_STEP_LINK);
    expect(EQUIPMENT_STEP_LINK).toBe('/onboarding?step=4');
  });

  it('error: an alert with the read error', () => {
    mocked = { kind: 'error' };
    const markup = view();
    expect(markup).toContain('role="alert"');
    expect(markup).toContain('Не удалось прочитать план на телефоне.');
  });

  it('ready with ModelPlan prop: shows the model-review button', () => {
    mocked = { kind: 'ready', plan: PLAN, current: 1 };
    resetHooks();
    const markup = html(
      <MemoryRouter>
        <PlanView ModelPlan={ModelPlanStub} />
      </MemoryRouter>,
    );
    expect(markup).toContain('Пересмотреть план с моделью');
  });

  it('pressing model-review with no profile: shows read error and does not continue flow', async () => {
    mocked = { kind: 'ready', plan: PLAN, current: 1 };
    readProfileMock.mockResolvedValueOnce(null);
    readCurrentPlanMock.mockClear();
    savePlanVersionMock.mockClear();
    ModelPlanStub.mockClear();

    resetHooks();
    const press = findNode(
      renderInteractive(),
      (value) => value.props.onClick !== undefined && nodeText(value) === 'Пересмотреть план с моделью',
    );
    const onPress = nodeClick(press);
    expect(onPress).toBeTypeOf('function');
    onPress?.();
    await flush();
    const afterPress = renderInteractive();

    expect(textOf(afterPress)).toContain('Не удалось прочитать план на телефоне.');
    expect(readCurrentPlanMock).not.toHaveBeenCalled();
    expect(savePlanVersionMock).not.toHaveBeenCalled();
    expect(ModelPlanStub).not.toHaveBeenCalled();
  });

  it('accepting model result: reloads and renders board with the new plan', async () => {
    const nextReady: StoredPlan & { status: 'ready' } = { ...PLAN, version: PLAN.version + 1, weeks: [...PLAN.weeks].reverse() };
    mocked = { kind: 'ready', plan: PLAN, current: 1 };
    readProfileMock.mockResolvedValue(PROFILE);
    readCurrentPlanMock.mockResolvedValueOnce(PLAN).mockResolvedValueOnce(nextReady);
    savePlanVersionMock.mockResolvedValue(nextReady);
    ModelPlanStub.mockClear();

    resetHooks();
    const press = findNode(
      renderInteractive(),
      (value) => value.props.onClick !== undefined && nodeText(value) === 'Пересмотреть план с моделью',
    );
    const onPress = nodeClick(press);
    onPress?.();
    await flush();
    const modelNode = renderInteractive();
    expect(modelNode).not.toBeNull();
    if (modelNode === null) return;
    expect(modelNode.type).toBe(ModelPlanStub);
    const onDone = (modelNode.props as { onDone(): void }).onDone;
    onDone();
    await flush();
    const afterDone = renderInteractive();
    const boardNode = findNode(afterDone, (value) => value.type === PlanBoard);
    expect((boardNode?.props as { plan?: unknown })?.plan).toEqual(nextReady);
  });
});
