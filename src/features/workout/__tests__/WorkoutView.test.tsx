import { renderToStaticMarkup as html } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { WorkoutView } from '../ui/WorkoutView';

describe('WorkoutView', () => {
  it('renders nothing while loading', () => {
    const m = html(
      <MemoryRouter>
        <WorkoutView />
      </MemoryRouter>,
    );
    expect(m).toBe('');
  });
});
