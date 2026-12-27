import { test, expect, USER } from '../fixtures/test'

/*
 * Real defects found while writing this suite. test.fail() means "this is
 * expected to fail today". Once you fix a bug, Playwright flags the test:
 * remove its test.fail() line and it becomes a normal regression test.
 */

test('BUG-1: "Recent Airtasker Jobs" shows the newest jobs', async ({ db, auth, app }) => {
  test.fail(true, 'Rows arrive newest first, then Dashboard reverses them and shows the oldest five')
  for (let n = 1; n <= 6; n++) db.seed('airtasker_jobs', { description: `Job ${n}`, status: 'Ongoing' })
  await auth.goto()
  await auth.login(USER.email, USER.password)
  await expect(app.main.getByText('Job 6', { exact: true })).toBeVisible({ timeout: 3000 })
})

test('BUG-2: a failed data migration shows an error and Retry', async ({ db, auth, page }) => {
  test.fail(true, 'App.tsx tests !migrationReady before migrationError, so it stays on "Preparing your data..."')
  db.failures.add('POST other_earnings')
  await page.addInitScript(() =>
    localStorage.setItem('otherEarnings', JSON.stringify([{ date: '2026-12-01', source: 'Old', amount: 5 }])))
  await auth.goto()
  await auth.login(USER.email, USER.password)
  await expect(auth.heading('Data migration failed')).toBeVisible({ timeout: 3000 })
})

test('BUG-3: expense inputs have accessible labels', async ({ signedIn: app }) => {
  test.fail(true, 'Labels in Expenses.tsx are not linked to their inputs')
  await app.open('Expenses')
  await expect(app.main.getByLabel('Expense Date')).toBeVisible({ timeout: 3000 })
})
