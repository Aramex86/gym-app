import { useState, type ReactNode } from 'react';
import { Button } from '@shared/ui/atoms/Button';
import { Chip } from '@shared/ui/atoms/Chip';
import { Icon, ICON_NAMES } from '@shared/ui/atoms/Icon';
import { IconButton } from '@shared/ui/atoms/IconButton';
import { Plate } from '@shared/ui/atoms/Plate';
import { BottomMenu } from '@shared/ui/molecules/BottomMenu';
import { ConfirmCard } from '@shared/ui/molecules/ConfirmCard';
import { ListGroup, ListRow } from '@shared/ui/molecules/ListRow';
import { SegmentedControl } from '@shared/ui/molecules/SegmentedControl';
import { BODY_MEASURES, BREAK_MONTHS, ChoiceCard, DayPicker, Drum, Ruler, StepHeader, type WeekDay } from '@features/onboarding';
import type { PlanDay, PlanExercise, StoredPlan } from '@entities/plan';
import { PlanBoard } from '@features/plan';
import { WorkoutHero } from '@features/today';
import {
  ActiveSet,
  DEFAULT_RATING,
  ExerciseProgress,
  FinishConfirm,
  NextExerciseCard,
  REST_SECONDS,
  RestTimer,
  SetRow,
  WorkoutTopBar,
  type ActiveSetValue,
} from '@features/workout';
import { ChangeRow, StatGrid, StatTile } from '@features/workout-review';
import { ProgressChart } from '@features/progress';
import { DishCard } from '@features/nutrition';
import styles from './DesignSystemPage.module.css';

/* pages/DesignSystemPage — every component of the design system in one place, with sample data.
   A reference for people and agents, not a screen of the app. */

const HERE = '/design-system';
const noop = () => undefined;

const sampleRow = (exerciseId: string, name: string, weightKg: number | null): PlanExercise => ({
  exerciseId,
  name,
  weightKg,
  sets: 4,
  reps: weightKg === null ? 10 : 8,
  repRange: weightKg === null ? { min: 10, max: 12 } : { min: 8, max: 12 },
});
const SAMPLE_DAYS: PlanDay[] = [
  {
    weekDay: 'mon',
    title: 'Грудь и спина',
    exercises: [
      sampleRow('bent-over-row', 'Тяга штанги в наклоне', 30),
      sampleRow('bench-press', 'Жим штанги лёжа', 37.5),
      sampleRow('push-up', 'Отжимания', null),
    ],
  },
  { weekDay: 'thu', title: 'Ноги и пресс', exercises: [sampleRow('squat', 'Приседания со штангой', 40)] },
];
const SAMPLE_PLAN: StoredPlan & { status: 'ready' } = {
  schemaVersion: 1,
  version: 1,
  createdOn: '2026-12-30',
  basis: { soreAreas: [], doctorFlags: [], doctorConfirmed: false, healthDetails: '' },
  status: 'ready',
  startDate: '2027-01-01',
  weeks: ([1, 2, 3, 4] as const).map((week) => ({ week, intro: week <= 2, days: SAMPLE_DAYS })),
};

function Sample({ name, children }: { name: string; children: ReactNode }) {
  return (
    <section className={styles.sample}>
      <h2 className={styles.name}>{name}</h2>
      {children}
    </section>
  );
}

export function DesignSystemPage() {
  const [gear, setGear] = useState<string[]>(['Штанга']);
  const [avoid, setAvoid] = useState<string[]>(['Орехи']);
  const [minutes, setMinutes] = useState(60);
  const [confirmed, setConfirmed] = useState(false);
  const [goal, setGoal] = useState('form');
  const [days, setDays] = useState<WeekDay[]>(['mon', 'wed', 'fri']);
  const [height, setHeight] = useState(180);
  const [months, setMonths] = useState(6);
  const [set, setSet] = useState<ActiveSetValue>({ weight: 42.5, reps: 8, rating: DEFAULT_RATING });
  const [rest, setRest] = useState(() => ({ endsAt: Date.now() + REST_SECONDS * 1000, total: REST_SECONDS }));
  const [accepted, setAccepted] = useState([true, true, false]);

  const toggle = (list: string[], word: string) => (list.includes(word) ? list.filter((w) => w !== word) : [...list, word]);
  const accept = (index: number) => (value: boolean) => setAccepted(accepted.map((a, i) => (i === index ? value : a)));

  return (
    <main className={styles.page}>
      <h1 className="text-title">Дизайн-система</h1>

      <h2 className="text-heading">shared/ui/atoms</h2>
      <Sample name="Button">
        <Button>Начать тренировку</Button>
        <Button variant="model">Отправить на разбор</Button>
        <Button variant="quiet">Загрузить копию</Button>
        <Button variant="outline">Пересмотреть план</Button>
        <Button variant="danger">Удалить все данные</Button>
        <Button disabled>Сначала ответ врача</Button>
      </Sample>
      <Sample name="IconButton, Icon">
        <div className={styles.line}>
          <IconButton icon="back" label="Назад" />
          <IconButton icon="close" label="Закрыть" />
          <IconButton icon="profile" label="Профиль" />
          <IconButton icon="settings" label="Настройки" />
        </div>
        <div className={styles.line}>
          {ICON_NAMES.map((name) => (
            <Icon key={name} name={name} />
          ))}
        </div>
      </Sample>
      <Sample name="Chip">
        <div className={styles.line}>
          {['Штанга', 'Гантели', 'Блоки'].map((word) => (
            <Chip key={word} selected={gear.includes(word)} onChange={() => setGear(toggle(gear, word))}>
              {word}
            </Chip>
          ))}
        </div>
        <div className={styles.line}>
          {['Орехи', 'Молочное', 'Рыба'].map((word) => (
            <Chip key={word} tone="avoid" selected={avoid.includes(word)} onChange={() => setAvoid(toggle(avoid, word))}>
              {word}
            </Chip>
          ))}
        </div>
      </Sample>
      <Sample name="Plate">
        <Plate size={200} busy className={styles.center} />
      </Sample>

      <h2 className="text-heading">shared/ui/molecules</h2>
      <Sample name="SegmentedControl">
        <SegmentedControl
          label="Минут на тренировку"
          options={[45, 60, 75, 90].map((value) => ({ value, label: String(value) }))}
          value={minutes}
          onChange={setMinutes}
        />
      </Sample>
      <Sample name="ListRow, ListGroup">
        <ListRow to={HERE} caption="Сегодня тяжелее: жим лёжа" value="42,5 → 45 кг" tone="growth" />
        <ListGroup>
          <ListRow to={HERE} caption="Цель" value="Вернуть форму" />
          <ListRow to={HERE} caption="Дни" value="Пн, Ср, Пт" />
        </ListGroup>
      </Sample>
      <Sample name="ConfirmCard">
        <ConfirmCard title="Врач разрешил мне нагрузку" text="Без этого план не составим" confirmed={confirmed} onChange={setConfirmed} />
      </Sample>
      <Sample name="BottomMenu">
        <BottomMenu
          label="Разделы"
          items={[
            { to: HERE, label: 'Сегодня', icon: 'today' },
            { to: '/plan', label: 'План', icon: 'plan' },
            { to: '/progress', label: 'Прогресс', icon: 'progress' },
            { to: '/food', label: 'Питание', icon: 'food' },
          ]}
        />
      </Sample>

      <h2 className="text-heading">features/onboarding</h2>
      <Sample name="StepHeader">
        <StepHeader step={3} total={6} onBack={noop} />
      </Sample>
      <Sample name="ChoiceCard">
        <ChoiceCard title="Вернуть форму" text="Мягкий вход после перерыва" selected={goal === 'form'} onSelect={() => setGoal('form')} />
        <ChoiceCard title="Набрать массу" text="Больше подходов и объёма" selected={goal === 'mass'} onSelect={() => setGoal('mass')} />
      </Sample>
      <Sample name="DayPicker">
        <DayPicker value={days} onChange={setDays} />
      </Sample>
      <Sample name="Ruler">
        <Ruler {...BODY_MEASURES.height} value={height} onChange={setHeight} />
      </Sample>
      <Sample name="Drum">
        <Drum label="Месяцев без зала" valueText={`${months} мес.`} {...BREAK_MONTHS} value={months} onChange={setMonths} />
      </Sample>

      <h2 className="text-heading">features/today</h2>
      <Sample name="WorkoutHero">
        <WorkoutHero title="Грудь и спина" details="6 упражнений, около часа" action={{ label: 'Начать тренировку', onPress: noop }} />
      </Sample>

      <h2 className="text-heading">features/workout</h2>
      <Sample name="SetRow">
        <SetRow number={1} weight={45} reps={8} rating={2} onEdit={noop} />
        <SetRow number={2} weight={45} reps={8} />
        <SetRow number={3} weight={null} reps={10} />
      </Sample>
      <Sample name="WorkoutTopBar">
        <WorkoutTopBar title="Грудь и спина" minutes={null} pain={false} onBack={noop} onPain={noop} />
      </Sample>
      <Sample name="ExerciseProgress">
        <ExerciseProgress
          label="Упражнение 3 из 6"
          segments={[
            { state: 'done', share: 1 },
            { state: 'done', share: 1 },
            { state: 'current', share: 0.5 },
            { state: 'todo', share: 0 },
            { state: 'todo', share: 0 },
            { state: 'todo', share: 0 },
          ]}
        />
      </Sample>
      <Sample name="NextExerciseCard">
        <NextExerciseCard name="Жим штанги лёжа" main={false} onOpen={noop} />
        <NextExerciseCard name="Жим штанги лёжа" main onOpen={noop} />
      </Sample>
      <Sample name="FinishConfirm">
        <FinishConfirm onFinish={noop} onContinue={noop} />
      </Sample>
      <Sample name="ActiveSet: NumberField, RatingBar">
        <ActiveSet value={set} weightStep={2.5} onChange={setSet} onDone={noop} />
      </Sample>
      <Sample name="RestTimer">
        <RestTimer
          endsAt={rest.endsAt}
          totalSeconds={rest.total}
          onExtend={(seconds) => setRest({ endsAt: rest.endsAt + seconds * 1000, total: rest.total + seconds })}
          onFinish={() => setRest({ endsAt: Date.now() + REST_SECONDS * 1000, total: REST_SECONDS })}
        />
      </Sample>

      <h2 className="text-heading">features/workout-review</h2>
      <Sample name="StatTile, StatGrid">
        <StatGrid>
          <StatTile value="58" unit="минут" />
          <StatTile value="24" unit="подхода" />
          <StatTile value="3" unit="нагрузка" />
        </StatGrid>
      </Sample>
      <Sample name="ChangeRow">
        <ChangeRow exercise="Тяга штанги в наклоне" change="40 → 42,5 кг" kind="weight" accepted={accepted[0]!} onChange={accept(0)} />
        <ChangeRow exercise="Жим штанги лёжа, 45 кг" change="8 → 9 повторов" kind="reps" accepted={accepted[1]!} onChange={accept(1)} />
        <ChangeRow exercise="Вместо жима гантелей" change="Жим в тренажёре" kind="swap" accepted={accepted[2]!} onChange={accept(2)} />
      </Sample>

      <h2 className="text-heading">features/progress</h2>
      <Sample name="ProgressChart">
        <ProgressChart
          title="Жим лёжа"
          unit="кг"
          pointName="Неделя"
          points={[37.5, 42.5, 45, 45, 47.5, 47.5, 50, 50].map((value, i) => ({ label: String(i + 1), value }))}
        />
        <ProgressChart
          title="Поднято за неделю"
          unit="т"
          pointName="Неделя"
          kind="bars"
          points={[8, 9.5, 11.2, 11.6].map((value, i) => ({ label: String(i + 1), value }))}
        />
        <ProgressChart title="Вес тела" unit="кг" pointName="Неделя" points={[]} />
      </Sample>

      <h2 className="text-heading">features/plan</h2>
      <Sample name="План">
        <PlanBoard plan={SAMPLE_PLAN} current={3} />
      </Sample>

      <h2 className="text-heading">features/nutrition</h2>
      <Sample name="DishCard">
        <DishCard name="Курица с рисом" portion="130 г готовой курицы, овощи" proteinGrams={44} />
      </Sample>
    </main>
  );
}
