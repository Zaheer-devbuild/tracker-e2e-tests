import { test as base, expect } from '@playwright/test'
import { FakeSupabase, USER } from './fake-supabase'
import { AuthPage } from '../pages/AuthPage'
import { AppShell } from '../pages/AppShell'

type Fixtures = {
  db: FakeSupabase
  auth: AuthPage
  app: AppShell
  /** Opens the app already logged in */
  signedIn: AppShell
}

export const test = base.extend<Fixtures>({
  db: [
    async ({ page }, use) => {
      const db = new FakeSupabase()
      await db.install(page)
      await use(db)
    },
    { auto: true },
  ],
  auth: async ({ page }, use) => use(new AuthPage(page)),
  app: async ({ page }, use) => use(new AppShell(page)),
  signedIn: async ({ auth, app }, use) => {
    await auth.goto()
    await auth.login(USER.email, USER.password)
    await expect(app.signOut).toBeVisible()
    await use(app)
  },
})

export { expect, USER }
