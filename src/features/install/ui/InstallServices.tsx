/* features/install/ui — invisible wiring of the install feature (FSAA features layer, ui/). */
import { useLocation } from 'react-router-dom';
import { barVisible } from '../model/barVisible';
import { useAppUpdate } from '../model/useAppUpdate';
import { useStartPersist } from '../model/useStartPersist';
import { UpdateBar } from './UpdateBar';

/**
 * Registers the worker, runs the start-up persist ask and shows UpdateBar where allowed.
 * @returns the bar, or null when idle or on a workout path. Mount once, inside the router.
 */
export function InstallServices() {
  const { state, applyUpdate } = useAppUpdate();
  useStartPersist();
  const { pathname } = useLocation();
  if (state === 'idle' || !barVisible(pathname, state)) return null;
  return <UpdateBar state={state} onUpdate={applyUpdate} />;
}
