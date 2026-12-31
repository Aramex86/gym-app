/* pages/WorkoutPage — the Workout screen: composes WorkoutView from features/workout. No bottom menu here. */
import { WorkoutView } from '@features/workout';

export function WorkoutPage() {
  return (
    <main>
      <WorkoutView />
    </main>
  );
}
