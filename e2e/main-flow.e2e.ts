// Tooling (outside FSAA layers): e2e of the main flow, plan step 19. Runs in project phone-390.
import { expect, test, type Page } from '@playwright/test'
import { logExercise, logWorkout, onboard, startClock, toTrainingDay } from './helpers'

interface Load {
  weight: number | null
  reps: number
}

/** Every exercise row of the plan, by "week:day:name". Opens each day card of each week. */
async function readPlan(page: Page): Promise<Map<string, Load>> {
  await page.goto('/plan')
  const rows = new Map<string, Load>()
  for (let week = 1; week <= 4; week += 1) {
    await page.getByRole('button', { name: `Неделя ${week}`, exact: true }).click()
    const headers = page.locator('section button[aria-expanded]')
    const count = await headers.count()
    for (let day = 0; day < count; day += 1) {
      const header = headers.nth(day)
      if ((await header.getAttribute('aria-expanded')) !== 'true') await header.click()
      await expect(header).toHaveAttribute('aria-expanded', 'true')
      for (const item of await page.locator('section ul li').all()) {
        const [name = '', load = ''] = (await item.locator('span').allInnerTexts()).map((t) => t.trim())
        const match = /^(?:(.+) кг|Свой вес), (\d+) × (\d+)$/.exec(load)
        if (!match) throw new Error(`unreadable plan row: "${name}" "${load}"`)
        rows.set(`${week}:${day}:${name}`, {
          weight: match[1] === undefined ? null : Number(match[1].replace(',', '.')),
          reps: Number(match[3]),
        })
      }
    }
  }
  return rows
}

test('onboarding to accepted review changes the plan', async ({ context, page }) => {
  await startClock(context)
  await onboard(page)
  const before = await readPlan(page)

  await toTrainingDay(context, page)
  await page.getByRole('button', { name: 'Начать тренировку' }).click()
  await expect(page).toHaveURL(/\/workout$/)
  await expect(page.getByRole('button', { name: 'Подход готов' })).toBeVisible()

  const painName = (await page.locator('h1').innerText()).trim()
  await logExercise(page, { pain: 'afterFirst' })
  await expect(page.getByText('Отмечено: болит.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Болит', exact: true })).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('button', { name: /Следующее упражнение/ }).click()
  await expect(page.getByRole('button', { name: 'Подход готов' })).toBeVisible()
  await logWorkout(page)

  await page.getByRole('button', { name: 'Закончить тренировку' }).click()
  await expect(page).toHaveURL(/\/review$/)
  await expect(page.getByText('Новые веса')).toBeVisible()
  const changes = page.locator('button[aria-pressed]', { hasText: '→' })
  await expect(changes.first()).toBeVisible()
  const changed: string[] = []
  for (const row of await changes.all()) {
    const [name = ''] = (await row.locator('span span').allInnerTexts()).map((t) => t.trim())
    changed.push(name)
  }

  await page.getByRole('button', { name: 'Принять' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByText('Продолжить тренировку')).toHaveCount(0)

  const after = await readPlan(page)
  // The first day (week 1, day 0) is the one just trained; the rest are "later days".
  const later = [...after].filter(([key]) => !key.startsWith('1:0:'))
  const grew = (key: string, now: Load) => {
    const was = before.get(key)
    return was !== undefined && ((now.weight ?? 0) > (was.weight ?? 0) || now.reps > was.reps)
  }
  const nameOf = (key: string) => key.split(':').slice(2).join(':')

  const accepted = later.filter(([key]) => changed.includes(nameOf(key)) && nameOf(key) !== painName)
  expect(accepted.length, 'a later day shows a reviewed exercise').toBeGreaterThan(0)
  expect(accepted.some(([key, now]) => grew(key, now)), 'new reps or weight on a later day').toBe(true)

  for (const [key, now] of later.filter(([key]) => nameOf(key) === painName)) {
    const was = before.get(key)
    if (!was) continue
    expect((now.weight ?? 0) <= (was.weight ?? 0), `${key} weight not greater`).toBe(true)
    expect(now.reps <= was.reps, `${key} reps not greater`).toBe(true)
  }
})
