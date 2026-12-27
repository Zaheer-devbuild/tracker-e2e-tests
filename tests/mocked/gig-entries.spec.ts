import { test, expect } from '../fixtures/test'

// Uber and DiDi share the same form, so one data-driven suite covers both
const platforms = [
  { section: 'Uber', table: 'uber_entries', save: 'Save Uber Entry', saved: 'Saved Uber Entries', fees: 'Uber service fees' },
  { section: 'Didi', table: 'didi_entries', save: 'Save DiDi Entry', saved: 'Saved DiDi Entries', fees: 'DiDi service fees' },
] as const

// net = trips + tips + incentives - fees
const sums = [
  { name: 'typical shift', trips: '200', tips: '15.5', incentives: '30', fees: '45.25', net: 'A$200.25' },
  { name: 'fees above earnings', trips: '10', tips: '', incentives: '', fees: '25', net: 'A$-15.00' },
  { name: 'decimal rounding', trips: '0.1', tips: '0.2', incentives: '', fees: '', net: 'A$0.30' },
]

for (const p of platforms) {
  test.describe(`${p.section} entries`, () => {
    test.beforeEach(async ({ signedIn }) => signedIn.open(p.section))

    for (const s of sums) {
      test(`net earnings: ${s.name}`, async ({ signedIn: app }) => {
        await app.main.getByLabel('Trip earnings').fill(s.trips)
        await app.main.getByLabel('Tips').fill(s.tips)
        await app.main.getByLabel('Promotions').fill(s.incentives)
        await app.main.getByLabel(p.fees).fill(s.fees)
        await expect(app.amount('Estimated net earnings')).toHaveText(s.net)
      })
    }

    test('create and delete an entry', async ({ db, signedIn: app }) => {
      await expect(app.button(p.save)).toBeDisabled()
      await app.main.getByLabel('Date').fill('2026-12-05')
      await app.main.getByLabel('Trip earnings').fill('150')
      await app.button(p.save).click()
      await expect(app.heading(`${p.saved} (1)`)).toBeVisible()
      expect(db.tables[p.table][0]).toMatchObject({ date: '2026-12-05', net: 150 })

      await app.button('Delete').click()
      await app.confirmDelete()
      await expect(app.heading(`${p.saved} (0)`)).toBeVisible()
    })
  })
}
