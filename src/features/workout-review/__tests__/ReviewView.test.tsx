import { renderToStaticMarkup as html } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { ReviewView } from '../index';

describe('ReviewView', () => {
  it('renders nothing while loading', () => {
    const m = html(
      <MemoryRouter>
        <ReviewView />
      </MemoryRouter>,
    );
    expect(m).toBe('');
  });
});
