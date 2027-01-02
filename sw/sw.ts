// Layer: service worker (sw/), runtime. Wires install/activate/message/fetch to the pure rules in ./policy.
// Built by scripts/sw-build.mjs, which replaces the two placeholders below.
import { SHELL_URL, SKIP_WAITING_MESSAGE, cacheName, routeRequest, staleCaches } from './policy'

declare const self: ServiceWorkerGlobalScope

/* Replaced at build time by scripts/sw-build.mjs. Both literals must stay exactly like this. */
const PRECACHE: readonly string[] = ['__PRECACHE_MANIFEST__']
const VERSION = '__CACHE_VERSION__'

// WHY: plan step 4 - no skipWaiting() on install; the page asks for it via the message below.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(cacheName(VERSION))
      .then((c) => c.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' })))),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const stale = staleCaches(await caches.keys(), cacheName(VERSION))
      await Promise.all(stale.map((n) => caches.delete(n)))
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('message', (event) => {
  if (event.data?.type === SKIP_WAITING_MESSAGE) void self.skipWaiting()
})

// WHY: plan step 4 - the worker never calls cache.put; only the precache filled at install is served.
self.addEventListener('fetch', (event) => {
  const route = routeRequest(event.request, self.location.origin)
  if (route === 'pass') return
  // WHY: a server may send `Vary: Origin`; the page asks for its script and styles with `crossorigin`,
  // so without ignoreVary the stored files do not match and the app is blank offline.
  const options = { cacheName: cacheName(VERSION), ignoreVary: true }
  const target = route === 'shell' ? SHELL_URL : event.request
  event.respondWith(caches.match(target, options).then((hit) => hit ?? fetch(event.request)))
})
