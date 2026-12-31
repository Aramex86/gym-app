/* features/onboarding/model/summary — the five cards of screen 6 as plain data (no JSX).
   Texts come from config; the card never names a doctor condition. */
import type { OnboardingDraft } from '@entities/profile';
import { ONBOARDING_COPY as COPY } from '../config/copy';
import { EXPERIENCE_OPTIONS } from '../config/experience';
import { GOAL_OPTIONS } from '../config/goals';
import { SORE_AREA_OPTIONS } from '../config/health';
import { monthsText } from '../config/months';
import { ageText } from '../config/plural';
import { WEEK_DAYS } from '../config/weekDays';
import { bodyValues, breakValues, daysValues } from './flow';

/** One summary card. `step` is the screen a tap opens. */
export interface SummaryCardData {
  step: 1 | 2 | 3 | 4 | 5;
  label: string;
  value: string;
  detail?: string;
  tone: 'holo' | 'surface';
}

/** "Беречь" card: value and detail by the kit's four cases. */
function protectCard(draft: OnboardingDraft): Pick<SummaryCardData, 'value' | 'detail'> {
  const areas = SORE_AREA_OPTIONS.filter((o) => draft.soreAreas.includes(o.value));
  if (areas.length === 1 && areas[0].value === 'shoulders') {
    return { value: areas[0].label, detail: COPY.protectShoulders };
  }
  if (areas.length > 0) {
    return { value: areas.map((o) => o.label).join(', '), detail: COPY.protectAreas };
  }
  if (draft.doctorFlags.length > 0 && draft.doctorConfirmed) {
    return { value: COPY.protectNothing, detail: COPY.protectDoctor };
  }
  return { value: COPY.protectNothing, detail: COPY.protectNone };
}

/** The 5 cards in screen order: Цель, Параметры, Перерыв, Дни, Беречь. Values use the shown defaults. */
export function summaryCards(draft: OnboardingDraft): SummaryCardData[] {
  const body = bodyValues(draft);
  const pause = breakValues(draft);
  const plan = daysValues(draft);
  const goal = GOAL_OPTIONS.find((o) => o.value === draft.goal);
  const experience = EXPERIENCE_OPTIONS.find((o) => o.value === pause.experience);
  return [
    { step: 1, label: COPY.summaryGoal, value: goal?.title ?? '', tone: 'holo' },
    {
      step: 2,
      label: COPY.summaryParams,
      value: `${body.heightCm} см, ${body.weightKg} кг`,
      detail: ageText(body.age),
      tone: 'surface',
    },
    {
      step: 3,
      label: COPY.summaryBreak,
      value: monthsText(pause.breakMonths),
      detail: `Опыт ${(experience?.label ?? '').toLowerCase()}`,
      tone: 'surface',
    },
    {
      step: 4,
      label: COPY.summaryDays,
      value: WEEK_DAYS.filter((d) => plan.days.includes(d.value))
        .map((d) => d.short)
        .join(', '),
      detail: `По ${plan.minutes} минут`,
      tone: 'surface',
    },
    { step: 5, label: COPY.summaryProtect, ...protectCard(draft), tone: 'surface' },
  ];
}
