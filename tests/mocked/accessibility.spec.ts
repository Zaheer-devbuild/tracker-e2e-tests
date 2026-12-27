import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { test, expect } from '../fixtures/test'

// Fails on serious and critical WCAG A/AA problems; the full list is attached to the report
async function scan(page: Page, known: string[] = []) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  await test.info().attach('axe-violations', { body: JSON.stringify(violations, null, 2), contentType: 'application/json' })
  return violations
    .filter(v => (v.impact === 'serious' || v.impact === 'critical') && !known.includes(v.id))
    .map(v => `${v.id}: ${v.help}`)
}

test('login page has no serious accessibility violations', async ({ auth, page }) => {
  await auth.goto()
  await expect(auth.loginButton).toBeVisible()
  expect(await scan(page)).toEqual([])
})

// Known issues are listed per page, so anything new still fails the build
const pages = [
  { section: 'Dashboard', known: [] },
  { section: 'Airtasker', known: [] },
  { section: 'Uber', known: ['color-contrast'] },
  { section: 'Didi', known: ['color-contrast'] },
  { section: 'Other Earnings', known: ['color-contrast'] },
  { section: 'Expenses', known: ['label', 'select-name'] },
  { section: 'Reports', known: ['color-contrast', 'select-name'] },
] as const

for (const { section, known } of pages) {
  test(`${section} has no new serious accessibility violations`, async ({ signedIn: app }) => {
    await app.open(section)
    await expect(app.main.getByText(/^Loading/)).toHaveCount(0)
    expect(await scan(app.page, [...known])).toEqual([])
  })
}
