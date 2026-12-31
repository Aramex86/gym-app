import { TodayView } from '@features/today';
import { MainScreen, PROFILE_ACTION } from './MainScreen';

/* pages/TodayPage — the Today screen: the frame plus the today feature. */

export function TodayPage() {
  return (
    <MainScreen title="Сегодня" action={PROFILE_ACTION}>
      <TodayView />
    </MainScreen>
  );
}
