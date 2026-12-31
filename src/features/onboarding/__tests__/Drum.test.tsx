/* tests for Drum — row labels and the spinbutton attributes. */
import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Drum } from '../ui/Drum';

const props = { label: 'Месяцы', valueText: '6 месяцев', min: 0, max: 36, onChange: () => {} };
const rowLabel = (n: number) => `${n} мес.`;

describe('Drum', () => {
  it('labels the rows around the value when rowLabel is given', () => {
    const markup = html(<Drum {...props} value={6} rowLabel={rowLabel} />);
    for (const n of [4, 5, 6, 7, 8]) expect(markup).toContain(`aria-label="${n} мес."`);
    expect(markup).toContain('aria-valuenow="6"');
    expect(markup).toContain('role="spinbutton"');
  });

  it('leaves the empty rows above the minimum without a label', () => {
    const markup = html(<Drum {...props} value={0} rowLabel={rowLabel} />);
    expect(markup.match(/aria-label="\d+ мес\."/g)).toHaveLength(3);
    expect(markup).toContain('aria-label="0 мес."');
    expect(markup).toContain('aria-label="2 мес."');
  });

  it('has no row labels without rowLabel', () => {
    expect(html(<Drum {...props} value={6} />)).not.toContain('мес.');
  });
});
