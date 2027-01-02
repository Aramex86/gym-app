import { Route, Routes } from 'react-router-dom';
import { InstallServices } from '@features/install';
import { DesignSystemPage } from './DesignSystemPage';
import { TodayPage } from './TodayPage';
import { PlanPage } from './PlanPage';
import { ProgressPage } from './ProgressPage';
import { FoodPage } from './FoodPage';
import { ProfilePage } from './ProfilePage';
import { OnboardingPage } from './OnboardingPage';
import { WorkoutPage } from './WorkoutPage';
import { ReviewPage } from './ReviewPage';
import { NotFoundPage } from './NotFoundPage';

/* src/pages — the routing table: thin route components, business logic stays in features.
   In the Next.js template this layer IS the App Router (route files).
   Here it is react-router. Both templates share the SAME rule set. */

export function AppRouter() {
  return (
    <>
      <InstallServices />
      <Routes>
        <Route path="/" element={<TodayPage />} />
        <Route path="/plan" element={<PlanPage />} />
        <Route path="/progress" element={<ProgressPage />} />
        <Route path="/food" element={<FoodPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/workout" element={<WorkoutPage />} />
        <Route path="/review" element={<ReviewPage />} />
        <Route path="/design-system" element={<DesignSystemPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}
