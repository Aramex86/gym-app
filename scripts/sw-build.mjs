// Layer: tooling (scripts/), outside src/ layers. Vite build plugin that emits sw.js
// and injects the precache list and cache version into it (plan step 5).
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

/**
 * Turns build output paths into the sorted precache URL list.
 * Drops sw.js, source maps and .vite/**. Not for paths outside outDir.
 * @param {string[]} relPaths paths inside outDir with '/' separators
 * @returns {string[]} URLs like '/assets/a.js'
 */
export function precacheList(relPaths) {
  return relPaths
    .filter((p) => p !== 'sw.js' && !p.endsWith('.map') && p !== '.vite' && !p.startsWith('.vite/'))
    .map((p) => '/' + p)
    .sort()
}

/**
 * Hashes build files into a short cache version, independent of input order.
 * @param {{ path: string, bytes: Uint8Array }[]} entries
 * @returns {string} first 12 hex chars of SHA-256
 */
export function cacheVersion(entries) {
  const hash = crypto.createHash('sha256')
  const sorted = [...entries].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
  for (const e of sorted) {
    hash.update(e.path + '\0')
    hash.update(e.bytes)
  }
  return hash.digest('hex').slice(0, 12)
}

/**
 * Replaces both placeholders in the worker source; throws unless each occurs exactly once.
 * @param {string} source sw.js text
 * @param {string[]} urls precache URLs
 * @param {string} version cache version
 * @returns {string} the worker source with both placeholders replaced
 */
export function injectManifest(source, urls, version) {
  const replace = (src, name, re, value) => {
    const n = (src.match(re) ?? []).length
    if (n !== 1) throw new Error(`sw-build: placeholder ${name} found ${n} times in sw.js`)
    return src.replace(re, () => value)
  }
  let out = replace(source, '__PRECACHE_MANIFEST__', /\[\s*["']__PRECACHE_MANIFEST__["']\s*\]/g, JSON.stringify(urls))
  out = replace(out, '__CACHE_VERSION__', /["']__CACHE_VERSION__["']/g, JSON.stringify(version))
  return out
}

/** Lists files under dir recursively as '/'-separated paths relative to root. */
function walk(root, dir = root) {
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(root, full))
    else out.push(path.relative(root, full).split(path.sep).join('/'))
  }
  return out
}

/**
 * Vite plugin: builds sw/sw.ts as dist/sw.js (unhashed) and injects the precache manifest after bundling.
 * @returns {import('vite').Plugin}
 */
export function serviceWorkerPlugin() {
  let outDir = ''
  return {
    name: 'gym-sw',
    apply: 'build',
    config(userConfig) {
      const root = path.resolve(userConfig.root ?? process.cwd())
      return {
        build: {
          rollupOptions: {
            input: { index: path.join(root, 'index.html'), sw: path.join(root, 'sw', 'sw.ts') },
            output: {
              entryFileNames: (c) => (c.name === 'sw' ? 'sw.js' : 'assets/[name]-[hash].js'),
            },
          },
        },
      }
    },
    configResolved(c) {
      outDir = path.resolve(c.root, c.build.outDir)
    },
    closeBundle() {
      const swPath = path.join(outDir, 'sw.js')
      if (!fs.existsSync(swPath)) throw new Error('sw-build: sw.js was not emitted')
      const urls = precacheList(walk(outDir))
      const entries = urls.map((u) => ({ path: u, bytes: fs.readFileSync(path.join(outDir, u)) }))
      const version = cacheVersion(entries)
      fs.writeFileSync(swPath, injectManifest(fs.readFileSync(swPath, 'utf8'), urls, version))
      console.log(`sw-build: ${urls.length} files precached, version ${version}`)
    },
  }
}
