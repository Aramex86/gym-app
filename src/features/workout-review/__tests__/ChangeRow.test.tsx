import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ChangeRow } from '../index';

describe('features/workout-review ChangeRow', () => {
  it('paints an accepted change and keeps a declined one grey', () => {
    const row = (accepted: boolean) =>
      html(<ChangeRow exercise="Жим" change="40 → 42,5 кг" kind="weight" accepted={accepted} onChange={() => undefined} />);
    expect(row(true)).toContain('var(--mint)');
    expect(row(false)).not.toContain('var(--mint)');
    expect(row(false)).toContain('aria-pressed="false"');
  });
});
