// Layer: service worker (sw/), pure logic. Decides which requests the worker answers and which caches are stale.
// No `self`, no DOM, no Node: only `URL`, so it is unit-testable and safe to bundle into the worker.

/** Prefix of every cache this app owns; caches without it are never touched. */
export const CACHE_PREFIX = 'gym-app-'
/** Message the page posts to a waiting worker so it activates. */
export const SKIP_WAITING_MESSAGE = 'SKIP_WAITING'
/** Cached app shell that answers every page navigation. */
export const SHELL_URL = '/index.html'

/** 'pass' = worker does not answer; 'shell' = navigation answered with SHELL_URL; 'cache' = cache first, then network. */
export type FetchRoute = 'pass' | 'shell' | 'cache'

/**
 * True for '/api' and every path under '/api/'. '/apiary' is false.
 * @param pathname URL pathname, e.g. `new URL(url).pathname`.
 */
export function isApiPath(pathname: string): boolean {
  return pathname === '/api' || pathname.startsWith('/api/')
}

/**
 * Chooses how the worker handles a request.
 * @param req method, absolute url and request mode.
 * @param origin the worker's own origin; other origins are never answered.
 * Not for deciding cache contents; only for routing.
 */
export function routeRequest(
  req: { method: string; url: string; mode: string },
  origin: string,
): FetchRoute {
  if (req.method !== 'GET') return 'pass'
  const url = new URL(req.url)
  if (url.origin !== origin) return 'pass'
  if (isApiPath(url.pathname)) return 'pass'
  if (req.mode === 'navigate') return 'shell'
  return 'cache'
}

/** Cache name for a build version: CACHE_PREFIX + version. */
export function cacheName(version: string): string {
  return CACHE_PREFIX + version
}

/**
 * Names that start with CACHE_PREFIX and differ from `current`. Other caches are never listed.
 * @param names all cache names in the browser.
 * @param current the active cache name, which is kept.
 */
export function staleCaches(names: readonly string[], current: string): string[] {
  return names.filter((n) => n.startsWith(CACHE_PREFIX) && n !== current)
}
