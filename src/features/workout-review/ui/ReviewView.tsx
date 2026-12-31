/* features/workout-review/ui/ReviewView — content of the /review route (FSAA features layer).
   Composes the list of suggested changes from useReview; owns only the set of checked rows
   and the saving flag. */
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Button } from '@shared/ui/atoms/Button';
import { REVIEW_COPY } from '../config/copy';
import { useReview } from '../model/useReview';
import type { ReviewState } from '../model/review';
import { ChangeRow } from './ChangeRow';
import styles from './ReviewView.module.css';

type Ready = Extract<ReviewState, { kind: 'ready' }>;

function ReadyView({
  state,
  accept,
}: {
  state: Ready;
  accept: (accepted: ReadonlySet<string>) => Promise<boolean>;
}) {
  const navigate = useNavigate();
  const [checked, setChecked] = useState<ReadonlySet<string>>(
    () => new Set(state.rows.filter((r) => r.kind !== null).map((r) => r.exerciseId)),
  );
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);

  const toggle = (id: string, on: boolean) => {
    const next = new Set(checked);
    if (on) next.add(id);
    else next.delete(id);
    setChecked(next);
  };

  const submit = () => {
    setSaving(true);
    setSaveError(false);
    void accept(checked).then((ok) => {
      if (ok) {
        navigate('/', { replace: true });
      } else {
        setSaving(false);
        setSaveError(true);
      }
    });
  };

  const hasChanges = state.rows.some((r) => r.kind !== null);

  return (
    <div className={styles.page}>
      <h1 className={`text-title ${styles.title}`}>{REVIEW_COPY.title}</h1>
      {state.planIsNewer ? (
        <p className={`text-body ${styles.note}`}>{REVIEW_COPY.planIsNewer}</p>
      ) : state.lastOfPlan ? (
        <p className={`text-body ${styles.note}`}>{REVIEW_COPY.lastOfPlan}</p>
      ) : !hasChanges ? (
        <p className={`text-body ${styles.note}`}>{REVIEW_COPY.nothing}</p>
      ) : (
        <div className={styles.list}>
          {state.rows.map((row) =>
            row.kind !== null ? (
              <ChangeRow
                key={row.exerciseId}
                exercise={row.name}
                change={row.text}
                kind={row.kind}
                accepted={checked.has(row.exerciseId)}
                onChange={(on) => toggle(row.exerciseId, on)}
              />
            ) : (
              <div key={row.exerciseId} className={styles.plain}>
                <span className={`text-label ${styles.name}`}>{row.name}</span>
                <span className={`text-small ${styles.text}`}>{row.text}</span>
              </div>
            ),
          )}
        </div>
      )}
      <div className={styles.bottom}>
        {saveError && <p role="alert">{REVIEW_COPY.saveError}</p>}
        <Button disabled={saving} onClick={submit}>
          {REVIEW_COPY.accept}
        </Button>
      </div>
    </div>
  );
}

/**
 * Route content of `/review`: loading → nothing, error → alert, none → back to Today, ready → the list.
 * No props: all data comes from `useReview`. Not for other routes.
 */
export function ReviewView() {
  const { state, accept } = useReview();
  if (state.kind === 'loading') return null;
  if (state.kind === 'error') return <p role="alert">{REVIEW_COPY.readError}</p>;
  if (state.kind === 'none') return <Navigate to="/" replace />;
  return <ReadyView state={state} accept={accept} />;
}
