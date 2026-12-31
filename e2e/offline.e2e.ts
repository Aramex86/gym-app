// Tooling (outside FSAA layers): e2e of offline logging and restart, plan step 19. Runs in project phone-390.
import { expect, test } from '@playwright/test'
import { finishedRows, logWorkout, onboard, startClock, toTrainingDay } from './helpers'

test('a workout logged offline is complete after a restart', async ({ context, page }) => {
  await startClock(context)
  await onboard(page)
  await toTrainingDay(context, page)
  await page.getByRole('button', { name: 'Начать тренировку' }).click()
  await expect(page.getByRole('button', { name: 'Подход готов' })).toBeVisible()

  // The app is open, so going offline now tests logging, not loading.
  await context.setOffline(true)
  const { names, lastSets } = await logWorkout(page)
  await context.setOffline(false)
  await page.close()

  const restarted = await context.newPage()
  await restarted.goto('/')
  await expect(restarted.getByText('Продолжить тренировку')).toBeVisible()

  await restarted.goto('/workout')
  await expect(restarted.locator('h1')).toHaveText(names[names.length - 1] ?? '')
  await expect(finishedRows(restarted)).toHaveCount(lastSets)
  await expect(restarted.getByRole('button', { name: 'Подход готов' })).toHaveCount(0)

  await restarted.goto('/review')
  for (const name of names) {
    await expect(restarted.getByText(name, { exact: true })).toBeVisible()
  }
})

test('continues at the same set with the right rest time', async ({ context, page }) => {
  await startClock(context)
  await onboard(page)
  await toTrainingDay(context, page)
  await page.getByRole('button', { name: 'Начать тренировку' }).click()
  const ready = page.getByRole('button', { name: 'Подход готов' })
  // Wait for the workout screen: until then the title is still the one of Today.
  await expect(ready).toBeVisible()
  const name = (await page.locator('h1').innerText()).trim()

  await ready.click()
  // The clock keeps flowing, so the first second may already be gone.
  await expect(page.getByRole('timer')).toContainText(/1:(30|29)/)

  await context.clock.fastForward('00:30')
  await page.close()

  const restarted = await context.newPage()
  await restarted.goto('/workout')
  await expect(restarted.locator('h1')).toHaveText(name)
  await expect(finishedRows(restarted)).toHaveCount(1)
  await expect(restarted.getByRole('timer')).toContainText(/(0:59|1:00)/)
})

test('a failed write shows the error and no finished row', async ({ context, page }) => {
  await startClock(context)
  await onboard(page)
  await toTrainingDay(context, page)
  await page.getByRole('button', { name: 'Начать тренировку' }).click()
  await expect(page.getByRole('button', { name: 'Подход готов' })).toBeVisible()

  // KNOWLEDGE GAP answer: deleting the store needs a version upgrade, which the open connection
  // of the app blocks. Aborting every write transaction on the `workout` store fails the write the same way.
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (this: IDBObjectStore, ...args: Parameters<typeof put>) {
      const request = put.apply(this, args)
      if (this.name === 'workout') this.transaction.abort()
      return request
    }
  })

  await page.getByRole('button', { name: 'Подход готов' }).click()
  await expect(page.getByText('Не удалось сохранить. Попробуй ещё раз.')).toBeVisible()
  await expect(finishedRows(page)).toHaveCount(0)
})
