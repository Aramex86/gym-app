// Tooling (outside FSAA layers): e2e of the layout of four workout states, plan step 19.
// Runs in phone-390 and phone-360 (see playwright.config.ts).
import { expect, test } from '@playwright/test'
import { layoutProblems, logExercise, logWorkout, onboard, startClock, toTrainingDay } from './helpers'

test('four workout states fit the phone screen', async ({ context, page }) => {
  await startClock(context)
  await onboard(page)
  await toTrainingDay(context, page)
  await page.getByRole('button', { name: 'Начать тренировку' }).click()
  const ready = page.getByRole('button', { name: 'Подход готов' })
  await expect(ready).toBeVisible()

  expect(await layoutProblems(page), 'open set').toEqual([])

  await ready.click()
  await expect(page.getByRole('timer')).toBeVisible()
  expect(await layoutProblems(page), 'rest after set 1').toEqual([])

  await page.getByRole('timer').locator('..').getByRole('button', { name: 'Дальше', exact: true }).click()
  await logExercise(page)
  await expect(page.getByRole('button', { name: 'Подход готов' })).toHaveCount(0)
  expect(await layoutProblems(page), 'exercise done').toEqual([])

  await logWorkout(page)
  await page.getByRole('button', { name: 'Закончить тренировку' }).click()
  await expect(page).toHaveURL(/\/review$/)
  await expect(page.getByText('Новые веса')).toBeVisible()
  expect(await layoutProblems(page), 'review list').toEqual([])
})
