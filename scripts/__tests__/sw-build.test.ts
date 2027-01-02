// Layer: tooling tests (scripts/). Checks the pure helpers of scripts/sw-build.mjs.
import { describe, expect, it } from 'vitest'
import { cacheVersion, injectManifest, precacheList } from '../sw-build.mjs'

const enc = (s: string) => new TextEncoder().encode(s)

describe('precacheList', () => {
  it('filters, prefixes and sorts', () => {
    expect(
      precacheList(['index.html', 'assets/a-1.js', 'assets/a-1.js.map', 'sw.js', '.vite/manifest.json', 'icons/icon-192.png']),
    ).toEqual(['/assets/a-1.js', '/icons/icon-192.png', '/index.html'])
  })
})

describe('cacheVersion', () => {
  const a = { path: 'a', bytes: enc('1') }
  const b = { path: 'b', bytes: enc('2') }
  it('is 12 hex chars', () => {
    expect(cacheVersion([a, b])).toMatch(/^[0-9a-f]{12}$/)
  })
  it('ignores input order', () => {
    expect(cacheVersion([a, b])).toBe(cacheVersion([b, a]))
  })
  it('changes when one byte changes', () => {
    expect(cacheVersion([a, b])).not.toBe(cacheVersion([a, { path: 'b', bytes: enc('3') }]))
  })
})

describe('injectManifest', () => {
  const src = 'const P=["__PRECACHE_MANIFEST__"];const V="__CACHE_VERSION__";'
  it('replaces both placeholders', () => {
    const out = injectManifest(src, ['/a.js'], 'abc')
    expect(out).toContain('["/a.js"]')
    expect(out).toContain('"abc"')
  })
  it('throws when the version placeholder is missing', () => {
    expect(() => injectManifest('const P=["__PRECACHE_MANIFEST__"];', [], 'x')).toThrow(
      'placeholder __CACHE_VERSION__ found 0 times',
    )
  })
  it('throws when the manifest placeholder appears twice', () => {
    expect(() => injectManifest(src + src, [], 'x')).toThrow('found 2 times')
  })
})
