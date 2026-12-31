import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Button } from '../Button';
import { Chip } from '../Chip';
import { IconButton } from '../IconButton';

describe('shared/ui/atoms', () => {
  it('Button does not submit a form unless asked', () => {
    expect(html(<Button>Дальше</Button>)).toContain('type="button"');
    expect(html(<Button type="submit">Дальше</Button>)).toContain('type="submit"');
  });

  it('IconButton always has a name', () => {
    expect(html(<IconButton icon="back" label="Назад" />)).toContain('aria-label="Назад"');
  });

  it('Chip tells its state', () => {
    expect(html(<Chip selected onChange={() => undefined}>Штанга</Chip>)).toContain('aria-pressed="true"');
  });

  it('Chip tile look adds the tile class and keeps aria-pressed', () => {
    const tile = html(<Chip look="tile" tone="warn" selected onChange={() => undefined}>Сердце</Chip>);
    expect(tile).toContain('tile');
    expect(tile).toContain('warn');
    expect(tile).toContain('aria-pressed="true"');
  });

  it('Chip without look renders without the tile class', () => {
    expect(html(<Chip selected onChange={() => undefined}>Штанга</Chip>)).not.toContain('tile');
  });
});
