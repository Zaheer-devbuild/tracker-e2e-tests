import { test, expect, USER } from '../fixtures/test'

test.describe('Authentication', () => {
  test.beforeEach(async ({ auth }) => auth.goto())

  test('approved user can log in and sign out @smoke @mobile', async ({ auth, app }) => {
    await auth.login(USER.email, USER.password)
    await expect(app.page.getByRole('heading', { name: 'Side Hustle Tracker' })).toBeVisible()
    await app.signOut.click()
    await expect(auth.heading('Welcome Back')).toBeVisible()
  })

  test('wrong password is rejected', async ({ auth, app }) => {
    await auth.login(USER.email, 'wrong-password')
    await expect(auth.page.getByText('Invalid login credentials')).toBeVisible()
    await expect(app.signOut).toBeHidden()
  })

  test('empty and badly formed input is blocked by the browser', async ({ auth }) => {
    await auth.loginButton.click()
    await expect(auth.email).toHaveJSProperty('validity.valueMissing', true)
    await auth.email.fill('not-an-email')
    await expect(auth.email).toHaveJSProperty('validity.typeMismatch', true)
  })

  test('new account request shows the pending message', async ({ auth }) => {
    await auth.page.getByRole('button', { name: 'Need access? Request an account' }).click()
    await auth.email.fill('new.person@example.com')
    await auth.password.fill('LongEnough1')
    await auth.page.getByRole('button', { name: 'Submit Request' }).click()
    await expect(auth.page.getByText(/will remain pending/)).toBeVisible()
  })
})

test.describe('Approval gate (authorisation)', () => {
  for (const [status, heading] of [['pending', 'Approval Pending'], ['rejected', 'Access Not Approved']] as const) {
    test(`${status} user cannot reach the tracker`, async ({ db, auth }) => {
      db.approval = status
      await auth.goto()
      await auth.login(USER.email, USER.password)
      await expect(auth.heading(heading)).toBeVisible()
      await expect(auth.page.getByRole('navigation')).toBeHidden()
    })
  }

  test('failed approval check can be retried', async ({ db, auth, app }) => {
    db.failures.add('GET user_profiles')
    await auth.goto()
    await auth.login(USER.email, USER.password)
    await expect(auth.heading('Unable to verify your account')).toBeVisible()
    db.failures.clear()
    await auth.page.getByRole('button', { name: 'Retry' }).click()
    await expect(app.signOut).toBeVisible()
  })
})
