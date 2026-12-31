/* pages/ReviewPage — the workout review screen: composes ReviewView from features/workout-review. No bottom menu here. */
import { ReviewView } from '@features/workout-review';

export function ReviewPage() {
  return (
    <main>
      <ReviewView />
    </main>
  );
}
