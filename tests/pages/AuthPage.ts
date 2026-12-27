import type { Page } from '@playwright/test'

export class AuthPage {
  constructor(readonly page: Page) {}

  heading = (name: string) => this.page.getByRole('heading', { name })
  get email() { return this.page.getByLabel('Email') }
  get password() { return this.page.getByLabel('Password') }
  get loginButton() { return this.page.getByRole('button', { name: 'Login', exact: true }) }

  async goto() { await this.page.goto('/') }

  async login(email: string, password: string) {
    await this.email.fill(email)
    await this.password.fill(password)
    await this.loginButton.click()
  }
}
