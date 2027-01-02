// Layer: tooling tests (scripts/). Checks findMarkers from scripts/check-bundle-secrets.mjs.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { findMarkers } from '../check-bundle-secrets.mjs'

const MARKER = 'marker-value-123456'
const dirs: string[] = []
function tmp(): string {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'bundle-secrets-'))
  dirs.push(d)
  return d
}
afterEach(() => {
  for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true })
})

describe('findMarkers', () => {
  it('reports a file containing the marker', () => {
    const d = tmp()
    const f = path.join(d, 'a.js')
    fs.writeFileSync(f, `x="${MARKER}"`)
    const r = findMarkers(d, [MARKER])
    expect(r.hits).toEqual([{ file: f, marker: MARKER }])
  })
  it('returns no hits and counts files when clean', () => {
    const d = tmp()
    fs.writeFileSync(path.join(d, 'a.js'), 'ok')
    fs.writeFileSync(path.join(d, 'b.js'), 'ok')
    expect(findMarkers(d, [MARKER])).toEqual({ files: 2, hits: [] })
  })
  it('searches nested folders', () => {
    const d = tmp()
    fs.mkdirSync(path.join(d, 'x', 'y'), { recursive: true })
    const f = path.join(d, 'x', 'y', 'deep.js')
    fs.writeFileSync(f, MARKER)
    const r = findMarkers(d, [MARKER])
    expect(r.files).toBe(1)
    expect(r.hits[0].file).toBe(f)
  })
  it('counts 0 files in an empty dir', () => {
    expect(findMarkers(tmp(), [MARKER]).files).toBe(0)
  })
})
