/* features/install/ui — the new-version bar (FSAA features layer, ui/). Dumb: the parent owns state and the update call. */
import { Button } from '@shared/ui/atoms/Button';
import { INSTALL_COPY } from '../config/copy';
import styles from './UpdateBar.module.css';

export interface UpdateBarProps {
  state: 'ready' | 'updating' | 'failed';
  onUpdate: () => void;
}

/**
 * Small bar that offers the new app version.
 * @param state `ready` and `failed` pick the text; `updating` disables the button.
 * @param onUpdate called when the button is pressed.
 * Not for the install prompt: this bar is only about updates.
 */
export function UpdateBar({ state, onUpdate }: UpdateBarProps) {
  return (
    <div role="status" className={styles.bar}>
      <span>{state === 'failed' ? INSTALL_COPY.failed : INSTALL_COPY.ready}</span>
      <Button variant="quiet" disabled={state === 'updating'} onClick={onUpdate}>
        {INSTALL_COPY.update}
      </Button>
    </div>
  );
}
