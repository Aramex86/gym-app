/* tests for features/plan/ui/PlanView — the board and the not-enough and error states. */
import type { ReactElement } from 'react';
import { renderToStaticMarkup as html } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { PlanDay, PlanWeek, PlanWeekNumber, StoredPlan } from '@entities/plan';
import { EQUIPMENT_STEP_LINK } from '../config/copy';
import type { PlanScreenState } from '../model/view';

const navigate = vi.hoisted(() => vi.fn());
vi.mock('react-router-dom', async (original) => ({
  ...(await original<typeof import('react-router-dom')>()),
  useNavigate: () => navigate,
}));

let mocked: PlanScreenState = { kind: 'loading' };
vi.mock('../model/usePlan', () => ({ usePlan: () => mocked }));

const { PlanBoard, PlanView } = await import('../ui/PlanView');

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
const board = (current: PlanWeekNumber) =>
  html(
    <MemoryRouter>
      <PlanBoard plan={PLAN} current={current} />
    </MemoryRouter>,
  );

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
  const view = () =>
    html(
      <MemoryRouter>
        <PlanView />
      </MemoryRouter>,
    );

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
    navigate.mockClear();
    // WHY: no DOM in this suite; PlanView only uses mocked hooks, so it can be called to get its element tree.
    const findClick = (node: unknown): (() => void) | undefined => {
      if (Array.isArray(node)) return node.map(findClick).find((f) => f !== undefined);
      if (typeof node !== 'object' || node === null) return undefined;
      const props = (node as ReactElement<{ onClick?: () => void; children?: unknown }>).props;
      return props?.onClick ?? findClick(props?.children);
    };
    const onClick = findClick(PlanView());
    expect(onClick).toBeDefined();
    onClick!();
    expect(navigate).toHaveBeenCalledWith(EQUIPMENT_STEP_LINK);
    expect(EQUIPMENT_STEP_LINK).toBe('/onboarding?step=4');
  });

  it('error: an alert with the read error', () => {
    mocked = { kind: 'error' };
    const markup = view();
    expect(markup).toContain('role="alert"');
    expect(markup).toContain('Не удалось прочитать план на телефоне.');
  });
});
