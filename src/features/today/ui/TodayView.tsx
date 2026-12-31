import { Navigate, useNavigate } from 'react-router-dom';
import { ListRow } from '@shared/ui/molecules/ListRow';
import { SUMMARY_LINK, TODAY_COPY } from '../config/copy';
import { useToday } from '../model/useToday';
import { WeekStrip } from './WeekStrip';
import { WorkoutHero } from './WorkoutHero';
import styles from './TodayView.module.css';

/* features/today/ui/TodayView — the content of the Today screen (FSAA features ui): week strip,
   Today card and the growth row, or the read error, or a redirect when no plan is stored.
   The food row is NOT rendered until task 15. */

/** Route content of `/`. Reads once on mount through useToday(); use inside MainScreen. */
export function TodayView() {
  const state = useToday();
  const navigate = useNavigate();
  if (state.kind === 'loading') return null;
  if (state.kind === 'error') return <p role="alert">{TODAY_COPY.readError}</p>;
  if (state.kind === 'missing') return <Navigate to={SUMMARY_LINK} replace />;
  const { week, card, growth } = state.screen;
  const target = card.action;
  return (
    <div className={styles.today}>
      <div className={styles.strip}>
        <WeekStrip days={week} />
      </div>
      <WorkoutHero
        title={card.title}
        details={card.details}
        action={target && { label: target.label, onPress: () => navigate(target.to) }}
      />
      {growth && <ListRow to={growth.to} caption={growth.caption} value={growth.value} tone="growth" />}
    </div>
  );
}
