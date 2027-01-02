// Layer: tooling tests (scripts/). Checks public/manifest.webmanifest and its links in index.html against the --bg token.
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/** Returns the value of a CSS custom property (e.g. `--bg`) from `css`, or null when it is absent. */
function colourOf(css: string, name: string): string | null {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = new RegExp(`${escaped}\\s*:\\s*([^;]+);`).exec(css)
  return match ? match[1].trim().toLowerCase() : null
}

const css = fs.readFileSync('src/shared/config/tokens.css', 'utf8')
const bg = colourOf(css, '--bg')
const manifest = JSON.parse(fs.readFileSync('public/manifest.webmanifest', 'utf8'))
const html = fs.readFileSync('index.html', 'utf8')

describe('colourOf', () => {
  it('finds --bg and returns null for a missing token', () => {
    expect(bg).not.toBeNull()
    expect(colourOf(css, '--nope')).toBeNull()
  })
})

describe('manifest', () => {
  it('has the basic fields', () => {
    expect(manifest.name).toBe('Gym app')
    expect(manifest.lang).toBe('ru')
    expect(manifest.display).toBe('standalone')
    expect(manifest.orientation).toBe('portrait')
  })

  it('uses the --bg token for both colours', () => {
    expect(bg).not.toBeNull()
    expect(manifest.background_color.toLowerCase()).toBe(bg)
    expect(manifest.theme_color.toLowerCase()).toBe(bg)
  })

  it('declares the icons and they exist under public/', () => {
    const icons: { src: string; sizes: string; purpose: string }[] = manifest.icons
    expect(icons).toHaveLength(3)
    expect(icons.filter((i) => i.sizes === '192x192')).toHaveLength(1)
    expect(icons.filter((i) => i.sizes === '512x512')).toHaveLength(2)
    expect(icons.filter((i) => i.purpose === 'maskable')).toHaveLength(1)
    for (const icon of icons) {
      expect(fs.existsSync(path.join('public', icon.src))).toBe(true)
    }
  })
})

describe('index.html', () => {
  it('links the manifest and sets theme-color to --bg', () => {
    expect(bg).not.toBeNull()
    expect(html).toContain('<link rel="manifest" href="/manifest.webmanifest" />')
    const meta = /<meta name="theme-color" content="([^"]+)"/.exec(html)
    expect(meta?.[1].toLowerCase()).toBe(bg)
  })
})
