import { test as setup, expect } from '@playwright/test'
import { AuthPage } from '../pages/AuthPage'

setup('log in once and save the session', async ({ page }) => {
  const { E2E_EMAIL, E2E_PASSWORD } = process.env
  if (!E2E_EMAIL || !E2E_PASSWORD) throw new Error('Add E2E_EMAIL and E2E_PASSWORD to .env.e2e.local')

  const auth = new AuthPage(page)
  await auth.goto()
  await auth.login(E2E_EMAIL, E2E_PASSWORD)
  await expect(page.getByRole('button', { name: 'Sign Out' })).toBeVisible({ timeout: 20_000 })
  await page.context().storageState({ path: 'playwright/.auth/user.json' })
})
