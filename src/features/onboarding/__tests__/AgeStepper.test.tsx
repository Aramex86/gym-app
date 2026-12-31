/* tests for AgeStepper — disabled buttons at the limits. */
import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AgeStepper } from '../ui/AgeStepper';

const props = { label: 'Возраст', min: 16, max: 90, minusLabel: 'Меньше', plusLabel: 'Больше', onChange: () => {} };
const buttonTag = (markup: string, label: string) => markup.match(new RegExp(`<button[^>]*aria-label="${label}"[^>]*>`))?.[0] ?? '';

describe('AgeStepper', () => {
  it('disables "Меньше" at the minimum', () => {
    const markup = html(<AgeStepper {...props} value={16} />);
    expect(buttonTag(markup, 'Меньше')).toContain('disabled');
    expect(buttonTag(markup, 'Больше')).not.toContain('disabled');
  });

  it('disables "Больше" at the maximum', () => {
    const markup = html(<AgeStepper {...props} value={90} />);
    expect(buttonTag(markup, 'Больше')).toContain('disabled');
    expect(buttonTag(markup, 'Меньше')).not.toContain('disabled');
  });

  it('enables both in the middle and shows the number', () => {
    const markup = html(<AgeStepper {...props} value={35} />);
    expect(buttonTag(markup, 'Меньше')).not.toContain('disabled');
    expect(buttonTag(markup, 'Больше')).not.toContain('disabled');
    expect(markup).toContain('>35<');
  });
});
