import { test, expect } from '../fixtures/test'

test.describe('Airtasker jobs', () => {
  test.beforeEach(async ({ signedIn }) => signedIn.open('Airtasker'))

  test('save is disabled until description and date are filled', async ({ signedIn: app }) => {
    const save = app.button('Save Job')
    await expect(save).toBeDisabled()
    await app.main.getByLabel('Job Description').fill('   ')
    await app.main.getByLabel('Job Date').fill('2026-12-01')
    await expect(save).toBeDisabled()
    await app.main.getByLabel('Job Description').fill('Assemble desk')
    await expect(save).toBeEnabled()
  })

  test('create, edit and delete a job @smoke @mobile', async ({ db, signedIn: app }) => {
    await test.step('create', async () => {
      await app.main.getByLabel('Customer').fill('Priya')
      await app.main.getByLabel('Job Description').fill('Assemble desk')
      await app.main.getByLabel('Job Date').fill('2026-12-01')
      await app.main.getByLabel('Job Amount').fill('120.5')
      await app.button('Save Job').click()
      await expect(app.heading('Saved Airtasker Jobs (1)')).toBeVisible()
      await expect(app.main.getByText('A$120.50')).toBeVisible()
      expect(db.tables.airtasker_jobs[0]).toMatchObject({ customer: 'Priya', final_amount: 120.5, status: 'Ongoing' })
    })

    await test.step('edit', async () => {
      await app.button('Edit').click()
      await expect(app.heading('Edit Airtasker Job')).toBeVisible()
      await app.main.getByLabel('Status').selectOption('Completed')
      await app.button('Update Job').click()
      await expect(app.main.getByText('Priya · 2026-12-01 · Completed')).toBeVisible()
    })

    await test.step('cancel then confirm delete', async () => {
      await app.button('Delete').click()
      await app.page.getByRole('button', { name: 'Cancel', exact: true }).click()
      await expect(app.heading('Saved Airtasker Jobs (1)')).toBeVisible()
      await app.button('Delete').first().click()
      await app.confirmDelete()
      await expect(app.main.getByText('No jobs recorded yet.')).toBeVisible()
      expect(db.tables.airtasker_jobs).toHaveLength(0)
    })
  })

  test('server error on save is shown and the form is kept', async ({ db, signedIn: app }) => {
    db.failures.add('POST airtasker_jobs')
    await app.main.getByLabel('Job Description').fill('Move boxes')
    await app.main.getByLabel('Job Date').fill('2026-12-02')
    await app.button('Save Job').click()
    // Supabase errors are plain objects, so the app shows its fallback text
    await expect(app.main.getByText('Unable to save job.')).toBeVisible()
    await expect(app.main.getByLabel('Job Description')).toHaveValue('Move boxes')
  })
})
