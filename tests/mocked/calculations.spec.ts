import { test, expect, USER } from '../fixtures/test'
import type { FakeSupabase } from '../fixtures/fake-supabase'

function seedMoney(db: FakeSupabase) {
  const job = { status: 'Completed', vehicle: 'G6' }
  db.seed('airtasker_jobs',
    { ...job, description: 'Paid this week', job_date: '2026-12-09', payment_date: '2026-12-10', final_amount: 100 },
    { ...job, description: 'Paid earlier this month', job_date: '2026-12-01', payment_date: '2026-12-02', final_amount: 50 },
    { ...job, description: 'Not paid yet', job_date: '2026-12-09', payment_date: null, final_amount: 999 },
    { ...job, description: 'Still going', status: 'Ongoing', job_date: '2026-12-09', final_amount: 70 })
  db.seed('uber_entries', { date: '2026-12-08', net: 200 })
  db.seed('didi_entries', { date: '2026-11-30', net: 40 })
  db.seed('other_earnings', { date: '2026-12-11', amount: 10, source: 'Cash' })
  db.seed('expenses',
    { date: '2026-12-09', payment_date: '2026-12-09', amount: 30, vehicle: 'G6', source: 'Uber', category: 'Charging' },
    { date: '2026-12-09', payment_date: '2026-12-09', amount: 20, vehicle: 'BYD', source: 'Personal', category: 'Fuel' })
}

test.beforeEach(async ({ page, db, auth, app }) => {
  // Freeze "today" so date filters give the same result on any day
  await page.clock.setFixedTime(new Date('2026-12-12T12:00:00+11:00'))
  seedMoney(db)
  await auth.goto()
  await auth.login(USER.email, USER.password)
  await expect(app.signOut).toBeVisible()
})

test('dashboard totals @smoke @mobile', async ({ app }) => {
  await expect(app.amount('Airtasker Earnings')).toHaveText('A$150.00')
  await expect(app.amount('Total Earnings')).toHaveText('A$400.00')
  await expect(app.amount('Total Expenses')).toHaveText('A$50.00')
  await expect(app.amount('Net Profit')).toHaveText('A$350.00')
  await expect(app.amount('Ongoing Jobs')).toHaveText('A$70.00')
})

test('report for the last 7 days excludes older income and personal expenses', async ({ app }) => {
  await app.open('Reports')
  await expect(app.amount('Total Earnings')).toHaveText('A$310.00')
  await expect(app.amount('Total Expenses')).toHaveText('A$30.00')
  await expect(app.amount('Net Profit')).toHaveText('A$280.00')
})

test('report for this month', async ({ app }) => {
  await app.open('Reports')
  await app.main.getByRole('combobox').selectOption('month')
  await expect(app.amount('Total Earnings')).toHaveText('A$360.00')
  await expect(app.amount('Net Profit')).toHaveText('A$330.00')
})
