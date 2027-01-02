// Layer: tooling (scripts/), outside src/ layers. Re-draws the Plate ornament
// (src/shared/ui/atoms/Plate.module.css) into PNG icons; colours come from tokens.css.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import zlib from 'node:zlib'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// Metal shades copied from src/shared/ui/atoms/Plate.module.css lines 9 and 11.
// face: radial-gradient(circle at 35% 25%, #2b3040, #101218 70%)
const FACE = { cx: 0.35, cy: 0.25, stop: 0.7, from: '#2b3040', to: '#101218' }
// well: radial-gradient(circle at 60% 80%, #262b3a, #0d0f15 72%)
const WELL = { cx: 0.6, cy: 0.8, stop: 0.72, from: '#262b3a', to: '#0d0f15' }

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))

/**
 * Reads the four plate tokens from tokens.css text.
 * @param {string} cssText contents of tokens.css
 * @returns {{bg:number[], outer:{from:number,stops:number[][]}, inner:object, core:object}}
 * @throws {Error} `token <name> not found` for the first missing token
 */
export function readTokens(cssText) {
  const find = (name, re) => {
    const m = cssText.match(re)
    if (!m) throw new Error(`token ${name} not found`)
    return m
  }
  const conic = (name) => {
    const m = find(name, new RegExp(`${name}:\\s*conic-gradient\\(from\\s+(-?[\\d.]+)deg,([^)]*)\\)`))
    return { from: Number(m[1]), stops: m[2].match(/#[0-9a-fA-F]{6}/g).map(hex) }
  }
  const bg = hex(find('--bg', /--bg:\s*(#[0-9a-fA-F]{6})/)[1])
  return { bg, outer: conic('--plate-outer'), inner: conic('--plate-inner'), core: conic('--plate-core') }
}

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

function conicColor(g, dx, dy) {
  const ang = ((((Math.atan2(dx, -dy) * 180) / Math.PI - g.from) % 360) + 360) % 360
  const n = g.stops.length - 1
  const pos = ang / (360 / n)
  const i = Math.min(Math.floor(pos), n - 1)
  return mix(g.stops[i], g.stops[i + 1], pos - i)
}

function radialColor(g, x, y, d) {
  const px = g.cx * d
  const py = g.cy * d
  const far = Math.hypot(Math.max(px, d - px), Math.max(py, d - py))
  const t = Math.min(1, Math.max(0, Math.hypot(x - px, y - py) / (g.stop * far)))
  return mix(hex(g.from), hex(g.to), t)
}

/** Colour (RGB) of the plate at offset (dx,dy) from the centre; plate outer radius R. */
function plateColor(tk, dx, dy, R) {
  const r = Math.hypot(dx, dy)
  const face = 0.96 * R
  const inner = 0.7 * face
  const well = 0.97 * inner
  const core = 0.38 * well
  const hole = 0.69 * core
  if (r > R) return null
  if (r <= hole) return tk.bg
  if (r <= core) return conicColor(tk.core, dx, dy)
  if (r <= well) return radialColor(WELL, dx + well, dy + well, 2 * well)
  if (r <= inner) return conicColor(tk.inner, dx, dy)
  if (r <= face) return radialColor(FACE, dx + face, dy + face, 2 * face)
  return conicColor(tk.outer, dx, dy)
}

/** Renders the icon as RGBA bytes. @param {number} side px @param {number} share plate diameter / side */
function render(tk, side, share) {
  const R = (side * share) / 2
  const c = side / 2
  const S = 4
  const px = Buffer.alloc(side * side * 4)
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const sum = [0, 0, 0]
      for (let sy = 0; sy < S; sy++) {
        for (let sx = 0; sx < S; sx++) {
          const col = plateColor(tk, x + (sx + 0.5) / S - c, y + (sy + 0.5) / S - c, R) ?? tk.bg
          for (let k = 0; k < 3; k++) sum[k] += col[k]
        }
      }
      const o = (y * side + x) * 4
      for (let k = 0; k < 3; k++) px[o + k] = Math.round(sum[k] / (S * S))
      px[o + 3] = 255
    }
  }
  return px
}

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc32 = (buf) => {
  let c = 0xffffffff
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const chunk = (type, data) => {
  const t = Buffer.from(type, 'ascii')
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])))
  return Buffer.concat([len, t, data, crc])
}

function encodePng(side, rgba) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(side, 0)
  ihdr.writeUInt32BE(side, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  const raw = Buffer.alloc(side * (1 + side * 4))
  for (let y = 0; y < side; y++) rgba.copy(raw, y * (1 + side * 4) + 1, y * side * 4, (y + 1) * side * 4)
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const FILES = [
  ['public/icons/icon-192.png', 192, 0.9],
  ['public/icons/icon-512.png', 512, 0.9],
  ['public/icons/icon-maskable-512.png', 512, 0.76],
]

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  let tk
  try {
    tk = readTokens(fs.readFileSync(path.join(root, 'src/shared/config/tokens.css'), 'utf8'))
  } catch (e) {
    console.error(`make-icons: ${e.message} in tokens.css`)
    process.exit(1)
  }
  for (const [file, side, share] of FILES) {
    const out = path.join(root, file)
    fs.mkdirSync(path.dirname(out), { recursive: true })
    fs.writeFileSync(out, encodePng(side, render(tk, side, share)))
    console.log(`make-icons: wrote ${file} (${side}x${side})`)
  }
}
