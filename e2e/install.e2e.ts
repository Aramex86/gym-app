// Tooling (outside FSAA layers): e2e of install and offline, plan step 14. Runs in project phone-390.
import { expect, test, type Page } from '@playwright/test'
import { onboard, startClock } from './helpers'

/** Waits until the service worker controls the page. Times out with the Playwright timeout: no retry, no skip. */
async function waitForWorker(page: Page): Promise<void> {
  await page.waitForFunction(() => navigator.serviceWorker?.controller !== null)
}

const SCREENS = ['/', '/plan', '/progress', '/food', '/profile', '/onboarding', '/workout', '/review']

test('manifest and icons are served', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/manifest.webmanifest')

  const res = await page.request.get('/manifest.webmanifest')
  expect(res.status()).toBe(200)
  const manifest = await res.json()
  expect(manifest.name).toBe('Gym app')
  expect(manifest.display).toBe('standalone')
  expect(manifest.orientation).toBe('portrait')
  expect(manifest.icons).toHaveLength(3)

  for (const icon of manifest.icons as { src: string }[]) {
    const iconRes = await page.request.get(icon.src)
    expect(iconRes.status(), icon.src).toBe(200)
    expect(iconRes.headers()['content-type'], icon.src).toMatch(/^image\/png/)
  }
})

test('the app is installable in Chromium', async ({ page }) => {
  await page.goto('/')
  await waitForWorker(page)
  const cdp = await page.context().newCDPSession(page)
  const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors')
  expect(installabilityErrors, JSON.stringify(installabilityErrors)).toEqual([])
})

test('main screens open offline after the first visit', async ({ context, page }) => {
  await startClock(context)
  await onboard(page)
  await waitForWorker(page)
  await context.setOffline(true)

  for (const path of SCREENS) {
    const res = await page.goto(path)
    expect(res?.fromServiceWorker(), path).toBe(true)
    await expect(page.locator('.screen *').first(), path).toBeVisible()
  }

  const restarted = await context.newPage()
  await restarted.goto('/')
  await expect(restarted.locator('.screen *').first()).toBeVisible()
})

test('/api answers are never cached', async ({ context, page }) => {
  await page.goto('/')
  await waitForWorker(page)

  await page.evaluate(() =>
    fetch('/api/ping').then(
      (r) => r.status,
      () => -1,
    ),
  )
  const cached = await page.evaluate(async () => {
    const urls: string[] = []
    for (const key of await caches.keys()) {
      const cache = await caches.open(key)
      for (const req of await cache.keys()) urls.push(req.url)
    }
    return urls
  })
  expect(cached.filter((url) => url.includes('/api/'))).toEqual([])

  await context.setOffline(true)
  const offline = await page.evaluate(() =>
    fetch('/api/ping').then(
      () => 'answered',
      () => 'network-error',
    ),
  )
  expect(offline).toBe('network-error')
})
