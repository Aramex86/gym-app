/* tests for UpdateBar — the three states of the new-version bar. */
import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { UpdateBar } from '../ui/UpdateBar';

const noop = () => {};

describe('UpdateBar', () => {
  it('ready shows the offer and an enabled button', () => {
    const markup = html(<UpdateBar state="ready" onUpdate={noop} />);
    expect(markup).toContain('Есть новая версия');
    expect(markup).toContain('Обновить');
    expect(markup).not.toContain('disabled');
  });

  it('updating disables the button', () => {
    expect(html(<UpdateBar state="updating" onUpdate={noop} />)).toContain('disabled');
  });

  it('failed shows the error text instead of the offer', () => {
    const markup = html(<UpdateBar state="failed" onUpdate={noop} />);
    expect(markup).toContain('Не удалось обновить. Попробуй ещё раз.');
    expect(markup).not.toContain('Есть новая версия');
  });
});
