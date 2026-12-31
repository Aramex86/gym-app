import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FinishConfirm } from '../ui/FinishConfirm';

describe('FinishConfirm', () => {
  it('contains the question and both buttons', () => {
    const m = html(<FinishConfirm onFinish={() => {}} onContinue={() => {}} />);
    expect(m).toContain('Остались подходы. Закончить тренировку?');
    expect(m).toContain('Закончить<');
    expect(m).toContain('Продолжить');
    expect(m).toContain('role="alertdialog"');
  });
});
