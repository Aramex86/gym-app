import { useState, type ComponentType } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import type { ModelPlanSource, PlanWeek, PlanWeekNumber } from '@entities/plan';
import { cx } from '@shared/libs/cx';
import { Button } from '@shared/ui/atoms/Button';
import { SegmentedControl } from '@shared/ui/molecules/SegmentedControl';
import { EQUIPMENT_STEP_LINK, PLAN_COPY, SUMMARY_LINK, WEEK_OPTIONS } from '../config/copy';
import { usePlan } from '../model/usePlan';
import { loadModelPlanSource, loadPlanScreen, type PlanScreenState, toggleCard, weekSubtitle } from '../model/view';
import { DayCard } from './DayCard';
import styles from './PlanView.module.css';

/* features/plan/ui/PlanView — the content of the Plan screen: the week switch and the day cards,
   or the "not enough" block, or the read error (FSAA feature ui). */

export interface PlanBoardProps {
  plan: { weeks: PlanWeek[] };
  /** The week that is going on now; chosen at first. */
  current: PlanWeekNumber;
}

export interface PlanViewProps {
  /** Optional model-plan flow shown from the ready state. */
  ModelPlan?: ComponentType<{ source: ModelPlanSource; onDone(): void; onCancel(): void }>;
}

/** Subtitle, week switch and day cards of a ready plan. One card is open at a time; the first at first.
    Not for a plan with status 'not-enough'. */
export function PlanBoard({ plan, current }: PlanBoardProps) {
  const [week, setWeek] = useState<PlanWeekNumber>(current);
  const [open, setOpen] = useState<number | null>(0);
  const selected = plan.weeks.find((item) => item.week === week) ?? plan.weeks[0];
  return (
    <div className={styles.board}>
      <p className={cx('text-small', styles.subtitle)}>{weekSubtitle(selected, current)}</p>
      <SegmentedControl label={PLAN_COPY.weeksLabel} options={WEEK_OPTIONS} value={week} onChange={setWeek} />
      <div className={styles.days}>
        {selected.days.map((day, index) => (
          <DayCard
            key={day.weekDay}
            id={`plan-day-${index}`}
            day={day}
            open={open === index}
            onToggle={() => setOpen(toggleCard(open, index))}
          />
        ))}
      </div>
    </div>
  );
}

/** The route content of /plan. Reads the stored plan; never builds one. Not for use inside another screen. */
export function PlanView({ ModelPlan }: PlanViewProps) {
  const loaded = usePlan();
  const [state, setState] = useState<PlanScreenState | null>(null);
  const [source, setSource] = useState<ModelPlanSource | null>(null);
  const [readError, setReadError] = useState(false);
  const navigate = useNavigate();
  const screen = state ?? loaded;

  const onModelPress = async () => {
    setReadError(false);
    const nextSource = await loadModelPlanSource();
    if (nextSource === null) {
      setReadError(true);
      return;
    }
    setSource(nextSource);
  };

  const onModelDone = () => {
    setSource(null);
    setReadError(false);
    setState({ kind: 'reload' });
    void loadPlanScreen().then((nextState) => {
      setState(nextState);
    });
  };

  const onModelCancel = () => {
    setSource(null);
    setReadError(false);
  };

  if (source !== null && ModelPlan !== undefined) {
    return <ModelPlan source={source} onDone={onModelDone} onCancel={onModelCancel} />;
  }

  switch (screen.kind) {
    case 'loading':
    case 'reload':
      return null;
    case 'error':
      return <p role="alert">{PLAN_COPY.readError}</p>;
    case 'missing':
      return <Navigate to={SUMMARY_LINK} replace />;
    case 'not-enough':
      return (
        <div className={styles.short}>
          <h2 className="text-heading">{PLAN_COPY.shortTitle}</h2>
          <p className={cx('text-body', styles.shortText)}>{PLAN_COPY.shortText}</p>
          <Button variant="main" onClick={() => navigate(EQUIPMENT_STEP_LINK)}>
            {PLAN_COPY.shortButton}
          </Button>
        </div>
      );
    case 'ready':
      return (
        <div className={styles.board}>
          <PlanBoard plan={screen.plan} current={screen.current} />
          {readError ? <p role="alert">{PLAN_COPY.readError}</p> : null}
          {ModelPlan === undefined ? null : (
            <Button variant="outline" onClick={() => void onModelPress()}>
              {PLAN_COPY.askModel}
            </Button>
          )}
        </div>
      );
  }
}
