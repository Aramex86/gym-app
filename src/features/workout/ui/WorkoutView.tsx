/* features/workout/ui/WorkoutView — content of the /workout route (FSAA features layer).
   Composes the screen from the session hook and the pure rules; owns only view state
   (the draft of the open set, the set being corrected, the finish confirm). */
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Button } from '@shared/ui/atoms/Button';
import { FALLBACK_WEIGHT_STEP_KG, REVIEW_LINK, TODAY_LINK, WORKOUT_COPY } from '../config/copy';
import {
  activeRest,
  elapsedMinutes,
  currentIndex,
  draftKey,
  exerciseState,
  hasSetsLeft,
  nextTarget,
  progressSegments,
  type SetDraft,
} from '../model/session';
import type { Rating } from '../config/ratingScale';
import { useWorkoutSession, type SessionActions, type SessionState } from '../model/useWorkoutSession';
import { whyLine } from '../model/why';
import { ActiveSet, type ActiveSetValue } from './ActiveSet';
import { ExerciseProgress } from './ExerciseProgress';
import { FinishConfirm } from './FinishConfirm';
import { NextExerciseCard } from './NextExerciseCard';
import { RestTimer } from './RestTimer';
import { SetRow } from './SetRow';
import { WorkoutTopBar } from './WorkoutTopBar';
import styles from './WorkoutView.module.css';

type Ready = Extract<SessionState, { kind: 'ready' }>;

/** Stored ratings are plain numbers; the UI takes the 1..5 scale. */
function asRating(n: number): Rating {
  return Math.min(5, Math.max(1, Math.round(n))) as Rating;
}

function toValue(d: SetDraft): ActiveSetValue {
  return { weight: d.weightKg, reps: d.reps, rating: d.rating };
}

function toDraft(v: ActiveSetValue): SetDraft {
  return { weightKg: v.weight, reps: v.reps, rating: v.rating };
}

function ReadyView({ state, actions }: { state: Ready; actions: SessionActions }) {
  const navigate = useNavigate();
  const { workout: w, history } = state;
  const index = currentIndex(w);
  const ex = exerciseState(w, index);
  const exercise = ex.exercise;
  const total = w.exercises.length;

  const [draft, setDraft] = useState<SetDraft>(ex.prefill);
  const [shownKey, setShownKey] = useState(draftKey(ex));
  const [editing, setEditing] = useState<{ setIndex: number; draft: SetDraft } | null>(null);
  const [editIndex, setEditIndex] = useState(index);
  const [confirm, setConfirm] = useState(false);

  // WHY: plan step 14 - the draft resets to prefill when the exercise, the done count or the
  // prefill itself (a corrected set) changes, but stays after a failed save (the key does not change then).
  const key = draftKey(ex);
  if (key !== shownKey) {
    setShownKey(key);
    setDraft(ex.prefill);
  }
  // Taking "Болит" back opens the sets again: the question is over.
  if (confirm && !ex.closed) setConfirm(false);
  if (editIndex !== index) {
    setEditIndex(index);
    setEditing(null);
    setConfirm(false);
  }

  const minutes = elapsedMinutes(w, new Date(state.now));
  const rest = activeRest(w, Date.now());
  const target = nextTarget(w, index);
  const step = exercise.weightStepKg ?? FALLBACK_WEIGHT_STEP_KG;
  const comingFrom = ex.done.length + (editing === null && ex.left > 0 ? 2 : 1);
  const comingCount = editing === null ? Math.max(0, ex.left - 1) : ex.left;

  const finish = () => {
    if (hasSetsLeft(w)) setConfirm(true);
    else navigate(REVIEW_LINK);
  };

  return (
    <div className={styles.page}>
      <WorkoutTopBar
        title={w.planDay.title}
        minutes={minutes === null ? null : WORKOUT_COPY.minutes(minutes)}
        pain={exercise.pain}
        onBack={() => {
          if (index > 0) void actions.go(index - 1);
          else navigate(TODAY_LINK);
        }}
        onPain={() => void actions.pain(index)}
      />
      <ExerciseProgress
        segments={progressSegments(w, index)}
        label={WORKOUT_COPY.progress(index + 1, total)}
      />
      <div className={styles.head}>
        <h1 className={`text-title ${styles.name}`}>{exercise.name}</h1>
        <p className={`text-body ${styles.why}`}>{whyLine(exercise, w, history)}</p>
      </div>

      <div className={styles.sets}>
        {ex.done.map((d) =>
          editing?.setIndex === d.setIndex ? (
            <ActiveSet
              key={d.setIndex}
              value={toValue(editing.draft)}
              weightStep={step}
              submitLabel={WORKOUT_COPY.save}
              onChange={(v) => setEditing({ setIndex: d.setIndex, draft: toDraft(v) })}
              onDone={() => {
                void actions.correct(d.setIndex, editing.draft).then((ok) => {
                  if (ok) setEditing(null);
                });
              }}
            />
          ) : (
            <SetRow
              key={d.setIndex}
              number={d.number}
              weight={d.set.weightKg}
              reps={d.set.reps}
              rating={asRating(d.set.rating)}
              onEdit={() =>
                setEditing({
                  setIndex: d.setIndex,
                  draft: { weightKg: d.set.weightKg, reps: d.set.reps, rating: asRating(d.set.rating) },
                })
              }
            />
          ),
        )}
        {editing === null && exercise.pain && (
          <p role="status" className={`text-body ${styles.why}`}>
            {target !== null ? WORKOUT_COPY.painNext : WORKOUT_COPY.painLast}
          </p>
        )}
        {editing === null && !exercise.pain && ex.left > 0 && (
          <ActiveSet
            value={toValue(draft)}
            weightStep={step}
            onChange={(v) => setDraft(toDraft(v))}
            onDone={() => void actions.done(index, draft)}
          />
        )}
        {Array.from({ length: comingCount }, (_, i) => (
          <SetRow
            key={`coming-${i}`}
            number={comingFrom + i}
            weight={ex.prefill.weightKg}
            reps={ex.prefill.reps}
          />
        ))}
      </div>

      <div className={styles.bottom}>
        {state.saveError && <p role="alert">{WORKOUT_COPY.saveError}</p>}
        {confirm && ex.closed && (
          <FinishConfirm onFinish={() => navigate(REVIEW_LINK)} onContinue={() => setConfirm(false)} />
        )}
        {ex.closed && !rest && !confirm && (
          <Button variant="outline" onClick={finish}>
            {WORKOUT_COPY.finish}
          </Button>
        )}
        {rest ? (
          <RestTimer
            endsAt={rest.endsAt}
            totalSeconds={rest.totalSeconds}
            onExtend={() => void actions.extend()}
            onFinish={() => void actions.endRest()}
          />
        ) : (
          target !== null && (
            <NextExerciseCard
              name={w.exercises[target]!.name}
              main={ex.closed}
              onOpen={() => void actions.go(target)}
            />
          )
        )}
      </div>
    </div>
  );
}

/**
 * Route content of `/workout`: loading → nothing, error → alert, none → back to Today, ready → the screen.
 * No props: all data comes from `useWorkoutSession`. Not for other routes.
 */
export function WorkoutView() {
  const [state, actions] = useWorkoutSession();
  if (state.kind === 'loading') return null;
  if (state.kind === 'error') return <p role="alert">{WORKOUT_COPY.readError}</p>;
  if (state.kind === 'none') return <Navigate to={TODAY_LINK} replace />;
  return <ReadyView state={state} actions={actions} />;
}
