/* tests for features/onboarding/config — options, ranges, months wording. */
import { describe, expect, it } from 'vitest';
import { GOAL_OPTIONS } from '../config/goals';
import { EXPERIENCE_OPTIONS } from '../config/experience';
import { monthsText } from '../config/months';
import { EQUIPMENT_OPTIONS, MINUTE_OPTIONS, daysAdvice } from '../config/days';
import { DOCTOR_OPTIONS, SORE_AREA_OPTIONS } from '../config/health';
import { ageText, daysWord } from '../config/plural';
import { AGE_RANGE, BODY_MEASURES, BREAK_MONTHS } from '../config/ranges';

describe('onboarding config', () => {
  it('lists the 4 goals in order', () => {
    expect(GOAL_OPTIONS.map((o) => o.title)).toEqual([
      'Вернуть форму',
      'Набрать массу',
      'Стать сильнее',
      'Похудеть',
    ]);
  });

  it('lists the 3 experience levels with their explanation lines', () => {
    expect(EXPERIENCE_OPTIONS.map((o) => o.label)).toEqual(['Новичок', 'Средний', 'Опытный']);
    expect(EXPERIENCE_OPTIONS.map((o) => o.text)).toEqual([
      'Почти не ходил, упражнения знаю плохо.',
      'Ходил регулярно, знаю основные упражнения.',
      'Тренировался годами, уверенно работаю со свободным весом.',
    ]);
  });

  it('writes months with the Russian plural', () => {
    const cases: [number, string][] = [
      [0, '0 месяцев'],
      [1, '1 месяц'],
      [2, '2 месяца'],
      [5, '5 месяцев'],
      [11, '11 месяцев'],
      [21, '21 месяц'],
      [22, '22 месяца'],
      [36, '36 месяцев'],
    ];
    for (const [n, text] of cases) expect(monthsText(n)).toBe(text);
  });

  it('keeps the ranges', () => {
    expect(AGE_RANGE).toMatchObject({ min: 16, max: 90 });
    expect(BODY_MEASURES.height).toMatchObject({ min: 140, max: 220 });
    expect(BODY_MEASURES.weight).toMatchObject({ min: 40, max: 160 });
    expect(BREAK_MONTHS).toEqual({ min: 0, max: 36 });
  });

  it('gives the days advice for every count', () => {
    expect(daysAdvice(0)).toBe('Выбери хотя бы один день');
    expect(daysAdvice(1)).toBe('Маловато: лучше от двух до четырёх');
    expect(daysAdvice(2)).toBe('Хорошо для возвращения');
    expect(daysAdvice(4)).toBe('Хорошо для возвращения');
    expect(daysAdvice(5)).toBe('Многовато: телу нужен отдых');
    expect(daysAdvice(7)).toBe('Многовато: телу нужен отдых');
  });

  it('writes days and age with the Russian plural', () => {
    expect([1, 2, 5, 21].map(daysWord)).toEqual(['день', 'дня', 'дней', 'день']);
    expect([21, 22, 35].map(ageText)).toEqual(['21 год', '22 года', '35 лет']);
  });

  it('lists minutes, equipment, areas and doctor tiles in order', () => {
    expect(MINUTE_OPTIONS.map((o) => o.value)).toEqual([45, 60, 75, 90]);
    expect(MINUTE_OPTIONS.map((o) => o.label)).toEqual(['45', '60', '75', '90']);
    expect(EQUIPMENT_OPTIONS.map((o) => o.label)).toEqual(['Штанга', 'Гантели', 'Блоки', 'Тренажёры', 'Турник', 'Гири']);
    expect(SORE_AREA_OPTIONS.map((o) => o.label)).toEqual(['Спина', 'Колени', 'Плечи', 'Шея', 'Локти', 'Кисти']);
    expect(DOCTOR_OPTIONS.map((o) => o.label)).toEqual(['Сердце', 'Давление', 'Операция', 'Свежая травма']);
  });
});
