import { renderToStaticMarkup as html } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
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
});
