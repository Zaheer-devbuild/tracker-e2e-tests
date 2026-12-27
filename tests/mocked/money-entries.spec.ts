import { test, expect } from '../fixtures/test'

test.describe('Other earnings', () => {
  test.beforeEach(async ({ signedIn }) => signedIn.open('Other Earnings'))

  for (const amount of ['', '0', '-5']) {
    test(`rejects amount "${amount}"`, async ({ signedIn: app }) => {
      await app.main.getByLabel('Date').fill('2026-12-05')
      await app.main.getByLabel('Income Source').fill('Cash job')
      await app.main.getByLabel('Amount').fill(amount)
      await expect(app.button('Save Earnings')).toBeDisabled()
    })
  }

  test('saves entries and keeps a running total', async ({ signedIn: app }) => {
    for (const [source, amount] of [['Cash job', '40'], ['Delivery', '2.5']]) {
      await app.main.getByLabel('Date').fill('2026-12-05')
      await app.main.getByLabel('Income Source').fill(source)
      await app.main.getByLabel('Amount').fill(amount)
      await app.button('Save Earnings').click()
      await expect(app.main.getByText(source, { exact: true })).toBeVisible()
    }
    await expect(app.main.getByText('A$42.50')).toBeVisible()
  })
})

test.describe('Expenses', () => {
  test.beforeEach(async ({ signedIn }) => signedIn.open('Expenses'))

  test('needs both dates and a positive amount, then saves', async ({ db, signedIn: app }) => {
    const save = app.button('Save Expense')
    await app.expenseField('Expense Date').fill('2026-12-03')
    await app.expenseField('Amount ($)').fill('18.4')
    await expect(save).toBeDisabled()
    await app.expenseField('Payment Date').fill('2026-12-03')
    await app.expenseField('Category').selectOption('Tolls')
    await save.click()
    await expect(app.heading('Saved Expenses (1)')).toBeVisible()
    expect(db.tables.expenses[0]).toMatchObject({ category: 'Tolls', amount: 18.4 })
  })

  test('load failure shows an error', async ({ db, signedIn: app }) => {
    db.failures.add('GET expenses')
    await app.open('Dashboard')
    await app.open('Expenses')
    await expect(app.main.getByText('Unable to load expenses.')).toBeVisible()
  })
})
