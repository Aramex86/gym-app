import { renderToStaticMarkup as html } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { BottomMenu } from '../BottomMenu';
import { SegmentedControl } from '../SegmentedControl';

describe('shared/ui/molecules', () => {
  it('SegmentedControl marks exactly one option', () => {
    const markup = html(
      <SegmentedControl label="Минуты" options={[{ value: 45, label: '45' }, { value: 60, label: '60' }]} value={60} onChange={() => undefined} />,
    );
    expect(markup.match(/aria-pressed="true"/g)).toHaveLength(1);
  });

  it('SegmentedControl renders an option ariaLabel only when given', () => {
    const markup = html(
      <SegmentedControl
        label="Недели"
        options={[{ value: 1, label: 'Нед. 1', ariaLabel: 'Неделя 1' }, { value: 2, label: 'Нед. 2' }]}
        value={1}
        onChange={() => undefined}
      />,
    );
    expect(markup).toContain('aria-label="Неделя 1"');
    expect(markup.match(/<button[^>]*aria-label=/g)).toHaveLength(1);
  });

  it('BottomMenu marks the current screen only', () => {
    const markup = html(
      <MemoryRouter initialEntries={['/plan']}>
        <BottomMenu
          label="Разделы"
          items={[
            { to: '/', label: 'Сегодня', icon: 'today' },
            { to: '/plan', label: 'План', icon: 'plan' },
          ]}
        />
      </MemoryRouter>,
    );
    expect(markup.match(/aria-current="page"/g)).toHaveLength(1);
    expect(markup).toMatch(/aria-current="page"[^>]*href="\/plan"/);
  });

  it('CodeDialog keeps submit disabled when the input is empty', async () => {
    const { CodeDialog } = await import('../CodeDialog');
    const markup = html(
      <CodeDialog title="Код" text="Код доступа" submitLabel="Подтвердить" cancelLabel="Отмена" onSubmit={() => undefined} onCancel={() => undefined} />,
    );

    expect(markup).toMatch(/<button[^>]*type="submit"[^>]*disabled/);
  });

  it('CodeDialog submit passes the typed value', async () => {
    const onSubmit = vi.fn();
    const preventDefault = vi.fn();
    vi.resetModules();
    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      return { ...actual, useId: () => 'code-id', useState: () => [' code-42 ', vi.fn()] };
    });

    const { CodeDialog } = await import('../CodeDialog');
    const element = CodeDialog({
      title: 'Код',
      text: 'Код доступа',
      submitLabel: 'Подтвердить',
      cancelLabel: 'Отмена',
      onSubmit,
      onCancel: () => undefined,
    });

    const children = element.props.children as unknown[];
    const form = children[1] as { props: { onSubmit: (event: { preventDefault: () => void }) => void } };
    form.props.onSubmit({ preventDefault });

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(' code-42 ');
    expect(preventDefault).toHaveBeenCalledTimes(1);
    vi.doUnmock('react');
    vi.resetModules();
  });

  it('CodeDialog shows the error line', async () => {
    const { CodeDialog } = await import('../CodeDialog');
    const markup = html(
      <CodeDialog
        title="Код"
        text="Код доступа"
        error="Код не подошёл"
        submitLabel="Подтвердить"
        cancelLabel="Отмена"
        onSubmit={() => undefined}
        onCancel={() => undefined}
      />,
    );

    expect(markup).toContain('role="alert"');
    expect(markup).toContain('Код не подошёл');
  });
});
