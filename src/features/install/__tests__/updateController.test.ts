// Layer: features/install tests. Covers model/updateController.ts with hand-made fakes (no DOM).
import { describe, expect, it, vi } from 'vitest';
import {
  createUpdateController,
  type SwContainer,
  type SwRegistration,
  type UpdateState,
} from '../model/updateController';

function fakeWorker(state = 'installing') {
  let fire = () => {};
  return {
    state,
    postMessage: vi.fn(),
    addEventListener: (_t: 'statechange', fn: () => void) => {
      fire = fn;
    },
    fire: () => fire(),
  };
}

function setup(opts: { controller?: boolean; waiting?: boolean; reject?: boolean } = {}) {
  const waiting = opts.waiting ? fakeWorker('installed') : null;
  let updateFound = () => {};
  const reg = {
    waiting,
    installing: null as ReturnType<typeof fakeWorker> | null,
    update: vi.fn(() => Promise.resolve()),
    addEventListener: (_t: 'updatefound', fn: () => void) => {
      updateFound = fn;
    },
  };
  let change = () => {};
  const container = {
    controller: opts.controller ? {} : null,
    register: vi.fn(() =>
      opts.reject ? Promise.reject(new Error('no')) : Promise.resolve(reg as SwRegistration),
    ),
    addEventListener: (_t: 'controllerchange', fn: () => void) => {
      change = fn;
    },
    removeEventListener: vi.fn(),
  } satisfies SwContainer;
  const states: UpdateState[] = [];
  const reload = vi.fn();
  const warn = vi.fn();
  let timerFn = () => {};
  const clearTimer = vi.fn();
  const ctrl = createUpdateController({
    container,
    reload,
    warn,
    onChange: (s) => states.push(s),
    setTimer: (fn) => {
      timerFn = fn;
      return 1;
    },
    clearTimer,
  });
  return {
    ctrl,
    reg,
    container,
    states,
    reload,
    warn,
    clearTimer,
    waiting,
    controllerChange: () => change(),
    updateFound: () => updateFound(),
    fireTimer: () => timerFn(),
  };
}

describe('createUpdateController', () => {
  it('stays idle on the first install', async () => {
    const t = setup();
    await t.ctrl.start();
    const w = fakeWorker('installed');
    t.reg.installing = w;
    t.updateFound();
    w.fire();
    expect(t.states).toEqual([]);
  });

  it('is ready with a controller and a waiting worker', async () => {
    const t = setup({ controller: true, waiting: true });
    expect(await t.ctrl.start()).toBe('registered');
    expect(t.container.register).toHaveBeenCalledWith('/sw.js', {
      type: 'module',
      scope: '/',
      updateViaCache: 'none',
    });
    expect(t.states).toEqual(['ready']);
  });

  it('becomes ready when an updatefound worker is installed', async () => {
    const t = setup({ controller: true });
    await t.ctrl.start();
    const w = fakeWorker('installing');
    t.reg.installing = w;
    t.updateFound();
    w.state = 'installed';
    w.fire();
    expect(t.states).toEqual(['ready']);
  });

  it('becomes ready when a worker already installing at start gets installed', async () => {
    const t = setup({ controller: true });
    const w = fakeWorker('installing');
    t.reg.installing = w;
    await t.ctrl.start();
    expect(t.states).toEqual([]);
    w.state = 'installed';
    w.fire();
    expect(t.states).toEqual(['ready']);
  });

  it('applyUpdate posts SKIP_WAITING and reloads once after controllerchange', async () => {
    const t = setup({ controller: true, waiting: true });
    await t.ctrl.start();
    t.ctrl.applyUpdate();
    expect(t.waiting?.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
    expect(t.states).toEqual(['ready', 'updating']);
    t.controllerChange();
    t.controllerChange();
    expect(t.reload).toHaveBeenCalledTimes(1);
    expect(t.clearTimer).toHaveBeenCalled();
  });

  it('does not reload on controllerchange without applyUpdate', async () => {
    const t = setup({ controller: true, waiting: true });
    await t.ctrl.start();
    t.controllerChange();
    expect(t.reload).not.toHaveBeenCalled();
  });

  it('fails when the timer fires before controllerchange', async () => {
    const t = setup({ controller: true, waiting: true });
    await t.ctrl.start();
    t.ctrl.applyUpdate();
    t.fireTimer();
    expect(t.states).toEqual(['ready', 'updating', 'failed']);
  });

  it('fails without a waiting worker and posts nothing', async () => {
    const t = setup({ controller: true, waiting: true });
    await t.ctrl.start();
    t.reg.waiting = null;
    t.ctrl.applyUpdate();
    expect(t.states).toEqual(['ready', 'failed']);
    expect(t.waiting?.postMessage).not.toHaveBeenCalled();
  });

  it('resolves failed and warns when register rejects', async () => {
    const t = setup({ reject: true });
    expect(await t.ctrl.start()).toBe('failed');
    expect(t.warn).toHaveBeenCalled();
    expect(t.states).toEqual([]);
  });

  it('swallows an update() rejection in checkNow', async () => {
    const t = setup({ controller: true });
    await t.ctrl.start();
    t.reg.update.mockReturnValueOnce(Promise.reject(new Error('offline')));
    expect(() => t.ctrl.checkNow()).not.toThrow();
    await Promise.resolve();
    expect(t.states).toEqual([]);
  });

  it('stop removes the listener and clears the timer', async () => {
    const t = setup({ controller: true, waiting: true });
    await t.ctrl.start();
    t.ctrl.applyUpdate();
    t.ctrl.stop();
    expect(t.container.removeEventListener).toHaveBeenCalled();
    expect(t.clearTimer).toHaveBeenCalled();
  });
});
