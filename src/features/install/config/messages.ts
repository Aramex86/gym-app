/* features/install/config — constants of the update flow (FSAA features layer, config/).
   Kept free of imports so sw/ tests can compare them with the service worker's copy. */

/** Message the page posts to a waiting worker so it activates. Must equal sw/policy.ts. */
export const SKIP_WAITING_MESSAGE = 'SKIP_WAITING';

/** How long the page waits for `controllerchange` after asking for the update. */
export const UPDATE_TIMEOUT_MS = 10_000;
