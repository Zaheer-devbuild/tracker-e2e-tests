import { test, expect } from '@playwright/test'
import { AppShell, type Section } from '../pages/AppShell'

// Read-only: looks at every page of the real site and changes nothing
const sections: Section[] = ['Dashboard', 'Airtasker', 'Uber', 'Didi', 'Other Earnings', 'Expenses', 'Reports']

test('every section loads without errors', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${new URL(r.url()).pathname}`) })

  await page.goto('/')
  const app = new AppShell(page)
  for (const section of sections) {
    await test.step(section, async () => {
      await app.open(section)
      await expect(app.main.getByRole('heading').or(app.main.getByText('Net Profit')).first()).toBeVisible()
      await expect(app.main.getByText(/^Loading/)).toHaveCount(0)
    })
  }
  expect(errors).toEqual([])
})
