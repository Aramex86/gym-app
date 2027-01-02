// Tooling (outside FSAA layers): shared Playwright helpers of the e2e specs, plan step 19.
// Texts are copied from src/features/*/config/copy.ts and days.ts: e2e cannot import the app aliases.
import { expect, type BrowserContext, type Page } from '@playwright/test'

/** Monday. The onboarding plan starts on the next chosen day after it. */
const MONDAY = new Date('2027-01-04T09:00:00Z')
/** Tuesday: the first training day of the plan the helpers build. */
const TUESDAY = new Date('2027-01-05T09:00:00Z')

const EQUIPMENT = ['Штанга', 'Гантели', 'Блоки', 'Тренажёры', 'Турник', 'Гири']

/** Installs the fake clock at Monday 2027-01-04. Call before the first `goto` of the test. */
export async function startClock(context: BrowserContext): Promise<void> {
  await context.clock.install({ time: MONDAY })
}

/**
 * Goes through /onboarding with the UI: every equipment item (plan is `ready`), Tuesday and Thursday.
 * Ends on /plan. Needs `startClock` to have run, so that "Tuesday" is the next day.
 */
export async function onboard(page: Page): Promise<void> {
  const next = page.getByRole('button', { name: 'Дальше', exact: true })
  await page.goto('/onboarding')
  await page.getByRole('button', { name: /Вернуть форму/ }).click()
  await next.click()
  await expect(page.getByText('Твои параметры')).toBeVisible()
  await next.click()
  await expect(page.getByText('Сколько месяцев ты не ходил?')).toBeVisible()
  await next.click()
  await expect(page.getByText('Когда тренируемся?')).toBeVisible()
  await page.getByRole('button', { name: 'Вторник', exact: true }).click()
  await page.getByRole('button', { name: 'Четверг', exact: true }).click()
  for (const label of EQUIPMENT) {
    await page.getByRole('button', { name: label, exact: true }).click()
  }
  await next.click()
  await expect(page.getByText('Что беречь?')).toBeVisible()
  await next.click()
  await page.getByRole('button', { name: 'Составить план' }).click()
  // `vite preview` serves no /api, so the model request fails and the ready template is taken.
  await page.getByLabel('Введи код, чтобы спросить модель.').fill('e2e-code')
  await page.getByRole('button', { name: 'Продолжить' }).click()
  await page.getByRole('button', { name: 'Взять шаблон' }).click()
  await expect(page).toHaveURL(/\/plan$/)
}

/** Moves the fake clock to Tuesday 2027-01-05 and opens Today. */
export async function toTrainingDay(context: BrowserContext, page: Page): Promise<void> {
  await context.clock.setSystemTime(TUESDAY)
  await page.goto('/')
}

/** Finished set rows of the open exercise (only they are buttons with a rating). */
export function finishedRows(page: Page) {
  return page.locator('button[data-rating]')
}

/**
 * Logs the open exercise with the defaults: "Подход готов" and, while the rest timer shows, "Дальше",
 * until no "Подход готов" is left.
 * @param opts.pain 'before' marks pain at once; 'afterFirst' logs one set, then marks pain and stops.
 * @returns the number of finished set rows at the end
 */
export async function logExercise(page: Page, opts: { pain?: 'before' | 'afterFirst' } = {}): Promise<number> {
  const ready = page.getByRole('button', { name: 'Подход готов' })
  const restNext = page.getByRole('timer').locator('..').getByRole('button', { name: 'Дальше', exact: true })
  const pain = page.getByRole('button', { name: 'Болит', exact: true })
  const markPain = async () => {
    await pain.click()
    await expect(pain).toHaveAttribute('aria-pressed', 'true')
  }

  if (opts.pain === 'before') {
    await markPain()
    return finishedRows(page).count()
  }
  while (await ready.isVisible()) {
    const before = await finishedRows(page).count()
    await ready.click()
    await expect(finishedRows(page)).toHaveCount(before + 1)
    if (await restNext.isVisible()) await restNext.click()
    if (opts.pain === 'afterFirst') {
      await markPain()
      break
    }
  }
  return finishedRows(page).count()
}

/**
 * Logs the open exercise, then presses "Следующее упражнение" and logs the next one, until the button is gone.
 * @returns the names of the logged exercises in order, and the finished rows of the last one
 */
export async function logWorkout(page: Page): Promise<{ names: string[]; lastSets: number }> {
  const names: string[] = []
  const nextExercise = page.getByRole('button', { name: /Следующее упражнение/ })
  const ready = page.getByRole('button', { name: 'Подход готов' })
  let lastSets = 0
  for (;;) {
    names.push((await page.locator('h1').innerText()).trim())
    lastSets = await logExercise(page)
    if (!(await nextExercise.isVisible())) break
    await nextExercise.click()
    await expect(ready).toBeVisible()
  }
  return { names, lastSets }
}

/**
 * Collects layout problems of the current screen: horizontal scroll, buttons/links under 44x44,
 * h1 or buttons outside the viewport, content wider than its box (cut off or sticking out). Returns readable lines; an empty list means a clean screen.
 */
export async function layoutProblems(page: Page): Promise<string[]> {
  const problems: string[] = []
  const viewport = page.viewportSize()
  if (!viewport) throw new Error('layoutProblems needs a viewport')
  const scroll = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  if (scroll.scrollWidth > scroll.innerWidth) {
    problems.push(`horizontal scroll: ${scroll.scrollWidth} > ${scroll.innerWidth}`)
  }

  const tooWide = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('main *')]
      .filter((el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1)
      .map((el) => `"${el.innerText.trim().slice(0, 30)}" needs ${el.scrollWidth}px, has ${el.clientWidth}px`),
  )
  problems.push(...tooWide)

  const inside = (box: { x: number; width: number }) => box.x >= 0 && box.x + box.width <= viewport.width
  const h1 = await page.locator('h1').first().boundingBox()
  if (!h1) problems.push('h1 is missing or hidden')
  else if (!inside(h1)) problems.push(`h1 outside the viewport: x=${h1.x} width=${h1.width}`)

  const controls = await page.locator('button, a, [role=button]').all()
  for (const control of controls) {
    if (!(await control.isVisible())) continue
    const box = await control.boundingBox()
    if (!box) continue
    const label = ((await control.innerText()) || (await control.getAttribute('aria-label')) || '?').trim().slice(0, 30)
    if (box.width < 44 || box.height < 44) {
      problems.push(`"${label}" is ${Math.round(box.width)}x${Math.round(box.height)}, under 44x44`)
    }
    if (!inside(box)) problems.push(`"${label}" outside the viewport: x=${box.x} width=${box.width}`)
  }
  return problems
}
