/* features/install/model — framework-free update controller (FSAA features layer).
   Model of UpdateBar: all browser objects are injected, so it is testable without a DOM. */
import { SKIP_WAITING_MESSAGE, UPDATE_TIMEOUT_MS } from '../config/messages';

export type UpdateState = 'idle' | 'ready' | 'updating' | 'failed';

export interface SwWorker {
  state: string;
  postMessage(message: unknown): void;
  addEventListener(type: 'statechange', fn: () => void): void;
}

export interface SwRegistration {
  waiting: SwWorker | null;
  installing: SwWorker | null;
  update(): Promise<unknown>;
  addEventListener(type: 'updatefound', fn: () => void): void;
}

export interface SwContainer {
  controller: unknown | null;
  register(url: string, options: RegistrationOptions): Promise<SwRegistration>;
  addEventListener(type: 'controllerchange', fn: () => void): void;
  removeEventListener(type: 'controllerchange', fn: () => void): void;
}

export interface UpdateDeps {
  container: SwContainer;
  reload: () => void;
  onChange: (state: UpdateState) => void;
  warn?: (...args: unknown[]) => void;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (id: unknown) => void;
}

/**
 * Creates the service-worker update controller.
 * @param deps injected browser objects and callbacks; `onChange` gets every new state.
 * @returns start/checkNow/applyUpdate/stop. Not for use before the page wants a service worker.
 */
export function createUpdateController(deps: UpdateDeps) {
  const { container, reload, onChange } = deps;
  const warn = deps.warn ?? (() => {});
  const setTimer = deps.setTimer ?? ((fn: () => void, ms: number) => setTimeout(fn, ms));
  const clearTimer =
    deps.clearTimer ?? ((id: unknown) => clearTimeout(id as ReturnType<typeof setTimeout>));

  let state: UpdateState = 'idle';
  let registration: SwRegistration | null = null;
  let timer: unknown = null;
  let applied = false;
  let reloaded = false;

  const setState = (next: UpdateState) => {
    if (next === state) return;
    state = next;
    onChange(next);
  };

  const clearPending = () => {
    if (timer !== null) clearTimer(timer);
    timer = null;
  };

  const onControllerChange = () => {
    // WHY: plan step 7 - the first install's clients.claim() also fires controllerchange; no reload then.
    if (!applied || reloaded) return;
    reloaded = true;
    clearPending();
    reload();
  };

  return {
    /** Registers the worker; resolves 'failed' (state stays idle) when registration rejects. */
    async start(): Promise<'registered' | 'failed'> {
      let reg: SwRegistration;
      try {
        reg = await container.register('/sw.js', {
          type: 'module',
          scope: '/',
          updateViaCache: 'none',
        });
      } catch (error) {
        warn('service worker: registration failed', error);
        return 'failed';
      }
      registration = reg;
      container.addEventListener('controllerchange', onControllerChange);
      // A worker is "new" only while a controller exists: the first install is not an update.
      if (container.controller && reg.waiting) setState('ready');
      const watch = (worker: SwWorker | null) => {
        if (!worker) return;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed' && container.controller) setState('ready');
        });
      };
      // WHY: review P1 - `updatefound` can fire before register() resolves; a worker already installing must be watched too.
      watch(reg.installing);
      reg.addEventListener('updatefound', () => watch(reg.installing));
      return 'registered';
    },

    /** Asks the browser to look for a new worker; offline errors are swallowed. */
    checkNow(): void {
      registration?.update().catch(() => {});
    },

    /** Activates the waiting worker; the page reloads on controllerchange. Only from ready/failed. */
    applyUpdate(): void {
      if (state !== 'ready' && state !== 'failed') return;
      const waiting = registration?.waiting;
      if (!waiting) {
        setState('failed');
        return;
      }
      applied = true;
      setState('updating');
      waiting.postMessage({ type: SKIP_WAITING_MESSAGE });
      clearPending();
      timer = setTimer(() => {
        timer = null;
        setState('failed');
      }, UPDATE_TIMEOUT_MS);
    },

    /** Removes the listener and the timer. */
    stop(): void {
      container.removeEventListener('controllerchange', onControllerChange);
      clearPending();
    },
  };
}
