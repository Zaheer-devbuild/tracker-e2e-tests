import { test, expect } from '@playwright/test'
import { AppShell } from '../pages/AppShell'

// Writes to the real database, so it runs only when you switch it on
test.skip(process.env.E2E_ALLOW_WRITES !== 'true', 'Set E2E_ALLOW_WRITES=true (use a test account)')

test('saved earnings survive a reload, then get cleaned up', async ({ page }) => {
  const tag = `E2E-${Date.now()}`
  const app = new AppShell(page)
  const row = app.main.locator('div.border-b').filter({ hasText: tag })

  await page.goto('/')
  await app.open('Other Earnings')
  await app.main.getByLabel('Date').fill('2020-01-01')
  await app.main.getByLabel('Income Source').fill(tag)
  await app.main.getByLabel('Amount').fill('0.01')
  await app.button('Save Earnings').click()

  try {
    await expect(row).toBeVisible()
    await page.reload()
    await app.open('Other Earnings')
    await expect(row).toBeVisible()
  } finally {
    await row.getByRole('button', { name: 'Delete' }).click()
    await app.confirmDelete()
    await expect(row).toHaveCount(0)
  }
})
