import type { Locator, Page } from '@playwright/test'

export type Section = 'Dashboard' | 'Airtasker' | 'Uber' | 'Didi' | 'Other Earnings' | 'Expenses' | 'Reports'

export class AppShell {
  constructor(readonly page: Page) {}

  get signOut() { return this.page.getByRole('button', { name: 'Sign Out' }) }
  get main() { return this.page.getByRole('main') }
  heading = (name: string | RegExp) => this.main.getByRole('heading', { name })
  button = (name: string) => this.main.getByRole('button', { name, exact: true })

  async open(section: Section) {
    await this.page.getByRole('navigation').getByRole('button', { name: section, exact: true }).click()
  }

  /** The amount shown on a summary card (Dashboard and Reports) */
  amount(title: string): Locator {
    return this.main.locator('p').getByText(title, { exact: true }).locator('xpath=following-sibling::p[1]')
  }

  /** Expenses labels are not linked to their inputs, so find the input by its wrapper */
  expenseField(label: string): Locator {
    return this.main.locator(`div:has(> label:text-is("${label}"))`).locator('input, select')
  }

  async confirmDelete() {
    // The dialog's button is outside <main> order, so it is the last "Delete"
    await this.page.getByRole('button', { name: 'Delete', exact: true }).last().click()
  }
}
