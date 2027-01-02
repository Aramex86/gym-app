/* tests for InstallServices — idle state renders nothing. */
import { renderToStaticMarkup as html } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { InstallServices } from '../ui/InstallServices';

describe('InstallServices', () => {
  it('renders nothing in the idle state', () => {
    const markup = html(
      <MemoryRouter initialEntries={['/']}>
        <InstallServices />
      </MemoryRouter>,
    );
    expect(markup).toBe('');
  });
});
