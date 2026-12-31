/* tests for HealthStep — doctor card, blocked button, details field, tile order. */
import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { DoctorFlag } from '@entities/profile';
import { HealthStep } from '../ui/HealthStep';

const noop = () => {};
const render = (doctorFlags: DoctorFlag[], doctorConfirmed = false) =>
  html(
    <HealthStep
      soreAreas={[]}
      doctorFlags={doctorFlags}
      doctorConfirmed={doctorConfirmed}
      healthDetails=""
      onChange={noop}
      onBack={noop}
      onNext={noop}
    />,
  );
const mainButton = (markup: string, label: string) => markup.match(new RegExp(`<button[^>]*>${label}</button>`))?.[0] ?? '';

describe('HealthStep', () => {
  it('shows no card and an enabled button without a doctor tile', () => {
    const markup = render([]);
    expect(markup).toContain('5 из 6');
    expect(markup).not.toContain('Врач разрешил мне нагрузку');
    expect(mainButton(markup, 'Дальше')).not.toContain('disabled');
  });

  it('shows the card and a disabled "Сначала ответ врача" until confirmed', () => {
    const markup = render(['bloodPressure']);
    expect(markup).toContain('Врач разрешил мне нагрузку');
    expect(markup).toContain('Без этого план не составим');
    expect(mainButton(markup, 'Сначала ответ врача')).toContain('disabled');
  });

  it('enables "Дальше" once confirmed', () => {
    const markup = render(['bloodPressure'], true);
    expect(mainButton(markup, 'Дальше')).not.toContain('disabled');
    expect(markup).not.toContain('Сначала ответ врача');
  });

  it('has a details field limited to 500 characters', () => {
    const markup = render([]);
    expect(markup).toContain('maxLength="500"');
    expect(markup).toContain('Подробности: например, болит при жиме над головой');
  });

  it('lists the 10 tiles in kit order', () => {
    const markup = render([]);
    const labels = ['Спина', 'Колени', 'Плечи', 'Шея', 'Локти', 'Кисти', 'Сердце', 'Давление', 'Операция', 'Свежая травма'];
    const positions = labels.map((label) => markup.indexOf(`>${label}</button>`));
    expect(positions.every((p) => p > 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });
});
