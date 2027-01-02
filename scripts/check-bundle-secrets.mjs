// Layer: tooling (scripts/). CI guard: the built dist/ must hold neither LLM_API_KEY nor APP_ACCESS_CODE.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Reads every file under `dir` recursively (UTF-8, binaries too) and reports marker hits.
 * @param {string} dir directory to scan; a missing dir counts as 0 files
 * @param {string[]} markers strings to look for
 * @returns {{ files: number, hits: Array<{ file: string, marker: string }> }}
 */
export function findMarkers(dir, markers) {
  let files = 0
  const hits = []
  const walk = (d) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (entry.isFile()) {
        files++
        const text = fs.readFileSync(full, 'utf8')
        for (const marker of markers) if (text.includes(marker)) hits.push({ file: full, marker })
      }
    }
  }
  if (fs.existsSync(dir)) walk(dir)
  return { files, hits }
}

/** Shortest accepted marker: a shorter value could match unrelated bytes in dist/ and give false hits. */
const MIN_MARKER_LENGTH = 12

function main() {
  const names = ['LLM_API_KEY', 'APP_ACCESS_CODE']
  let bad = false
  for (const name of names) {
    const v = process.env[name]
    if (!v || v.length < MIN_MARKER_LENGTH) {
      console.log(`bundle-secrets: ${name} is not set to a marker`)
      bad = true
    }
  }
  if (bad) return 1
  const { files, hits } = findMarkers(
    'dist',
    names.map((n) => process.env[n]),
  )
  if (files === 0) {
    console.log('bundle-secrets: dist/ is empty, build first')
    return 1
  }
  if (hits.length) {
    for (const h of hits) {
      const name = names.find((n) => process.env[n] === h.marker)
      console.log(`bundle-secrets: ${name} found in ${h.file}`)
    }
    return 1
  }
  console.log(`bundle-secrets: ${files} files checked, no key and no code`)
  return 0
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main())
}
