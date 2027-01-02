// Layer: tooling tests (scripts/). Checks the PNG icons written by scripts/make-icons.mjs.
import fs from 'node:fs'
import zlib from 'node:zlib'
import { describe, expect, it } from 'vitest'
// @ts-expect-error plain .mjs script without types
import { readTokens } from '../make-icons.mjs'

const BG = [0x07, 0x08, 0x0b, 0xff]
const CASES: [string, number, boolean][] = [
  ['public/icons/icon-192.png', 192, true],
  ['public/icons/icon-512.png', 512, true],
  ['public/icons/icon-maskable-512.png', 512, false],
]

describe.each(CASES)('%s', (file, side, ringCheck) => {
  const png = fs.readFileSync(file)
  const idat: Buffer[] = []
  let colorType = -1
  let w = 0
  let h = 0
  for (let p = 8; p < png.length; ) {
    const len = png.readUInt32BE(p)
    const type = png.toString('ascii', p + 4, p + 8)
    const data = png.subarray(p + 8, p + 8 + len)
    if (type === 'IHDR') {
      w = data.readUInt32BE(0)
      h = data.readUInt32BE(4)
      colorType = data[9]
    }
    if (type === 'IDAT') idat.push(data)
    p += 12 + len
  }
  const raw = zlib.inflateSync(Buffer.concat(idat))
  const px = (x: number, y: number) => {
    const o = y * (1 + side * 4) + 1 + x * 4
    return [...raw.subarray(o, o + 4)]
  }

  it('has PNG signature, size and RGBA colour type', () => {
    expect([...png.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    expect([w, h, colorType]).toEqual([side, side, 6])
  })
  it('has --bg in the corner and in the hole', () => {
    expect(px(0, 0)).toEqual(BG)
    expect(px(side / 2, side / 2)).toEqual(BG)
  })
  it.runIf(ringCheck)('has plate colour on the outer ring', () => {
    expect(px(side / 2, Math.round(side / 2 - 0.43 * side))).not.toEqual(BG)
  })
})

describe('readTokens', () => {
  it('throws when --plate-core is missing', () => {
    const css = fs
      .readFileSync('src/shared/config/tokens.css', 'utf8')
      .split('\n')
      .filter((l) => !l.includes('--plate-core'))
      .join('\n')
    expect(() => readTokens(css)).toThrow('token --plate-core not found')
  })
})
