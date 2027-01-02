// Layer: service worker tests (sw/). Covers the pure routing and cache-cleanup rules in sw/policy.ts.
import { describe, expect, it } from 'vitest'
import { SKIP_WAITING_MESSAGE, cacheName, routeRequest, staleCaches } from '../policy'
import { SKIP_WAITING_MESSAGE as PAGE_SKIP_WAITING_MESSAGE } from '../../src/features/install/config/messages'

const ORIGIN = 'http://localhost:4173'
const req = (method: string, path: string, mode: string) => ({
  method,
  url: path.startsWith('http') ? path : ORIGIN + path,
  mode,
})

describe('routeRequest', () => {
  it('passes api paths', () => {
    expect(routeRequest(req('GET', '/api/ping', 'cors'), ORIGIN)).toBe('pass')
    expect(routeRequest(req('GET', '/api', 'cors'), ORIGIN)).toBe('pass')
    expect(routeRequest(req('GET', '/api/plan?x=1', 'navigate'), ORIGIN)).toBe('pass')
  })
  it('passes a non-GET method', () => {
    expect(routeRequest(req('POST', '/plan', 'navigate'), ORIGIN)).toBe('pass')
  })
  it('passes another origin', () => {
    expect(routeRequest(req('GET', 'https://other.example/x.js', 'cors'), ORIGIN)).toBe('pass')
  })
  it('caches /apiary.js', () => {
    expect(routeRequest(req('GET', '/apiary.js', 'cors'), ORIGIN)).toBe('cache')
  })
  it('answers navigation with the shell', () => {
    expect(routeRequest(req('GET', '/plan', 'navigate'), ORIGIN)).toBe('shell')
  })
  it('caches assets', () => {
    expect(routeRequest(req('GET', '/assets/index-abc.js', 'cors'), ORIGIN)).toBe('cache')
  })
})

describe('cache names', () => {
  it('lists only stale app caches', () => {
    expect(staleCaches(['gym-app-a', 'gym-app-b', 'other'], 'gym-app-b')).toEqual(['gym-app-a'])
  })
  it('prefixes the version', () => {
    expect(cacheName('v1')).toBe('gym-app-v1')
  })
})

describe('skip-waiting message', () => {
  it('is the same in the page and the worker', () => {
    expect(PAGE_SKIP_WAITING_MESSAGE).toBe(SKIP_WAITING_MESSAGE)
  })
})
