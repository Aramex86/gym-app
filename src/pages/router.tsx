import { Route, Routes } from 'react-router-dom';
import { DesignSystemPage } from './DesignSystemPage';

/* src/pages — FSAA pages layer, Vite template.
   In the Next.js template this layer IS the App Router (route files).
   Here it is react-router: route compositions stay thin, business logic
   stays in features. Both templates share the SAME rule set. */

export function AppRouter() {
  return (
    <Routes>
      <Route path="/design-system" element={<DesignSystemPage />} />
    </Routes>
  );
}