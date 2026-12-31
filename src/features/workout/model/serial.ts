/* features/workout/model/serial — runs async tasks one after the other (FSAA features model).
   Pure helper: no storage, no React. */

/**
 * Returns a runner: each task starts only when the one before has settled, so two actions in the
 * same moment never work on the same old state. A failed task does not stop the next one.
 */
export function createSerial(): <T>(task: () => Promise<T>) => Promise<T> {
  let tail: Promise<unknown> = Promise.resolve();
  return (task) => {
    const result = tail.then(task);
    tail = result.catch(() => undefined);
    return result;
  };
}
