import type { Page, Route } from '@playwright/test'

// Every database and login call, on any host, so nothing reaches a real backend
const BACKEND = /^https?:\/\/[^/]+\/(auth|rest)\/v1\//
export const USER = { email: 'tester@example.com', password: 'Passw0rd!', id: '00000000-0000-4000-8000-000000000001' }

export type Row = Record<string, any> & { id: number }
export type Table = 'airtasker_jobs' | 'uber_entries' | 'didi_entries' | 'other_earnings' | 'expenses'

const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url')

/** In-memory stand-in for Supabase. Each test gets its own copy. */
export class FakeSupabase {
  tables: Record<Table, Row[]> = {
    airtasker_jobs: [], uber_entries: [], didi_entries: [], other_earnings: [], expenses: [],
  }
  approval: 'pending' | 'approved' | 'rejected' = 'approved'
  /** Requests matching "METHOD table" return HTTP 500, e.g. "GET expenses" */
  failures = new Set<string>()
  private nextId = 1000

  seed(table: Table, ...rows: Record<string, any>[]) {
    for (const row of rows) this.tables[table].push({ id: this.nextId++, ...row })
  }

  async install(page: Page) {
    await page.route(BACKEND, route => this.handle(route))
  }

  private reply(route: Route, status: number, body?: unknown) {
    return route.fulfill({
      status,
      headers: {
        'access-control-allow-origin': '*',
        'access-control-allow-headers': '*',
        'access-control-allow-methods': '*',
      },
      contentType: 'application/json',
      body: body === undefined ? '' : JSON.stringify(body),
    })
  }

  private session() {
    const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 3650
    const user = { id: USER.id, email: USER.email, aud: 'authenticated', role: 'authenticated' }
    return {
      access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: USER.id, exp })}.c2ln`,
      refresh_token: 'fake-refresh',
      token_type: 'bearer',
      expires_in: 3600,
      expires_at: exp,
      user,
    }
  }

  private async handle(route: Route) {
    const request = route.request()
    const method = request.method()
    const url = new URL(request.url())
    const path = url.pathname

    if (method === 'OPTIONS') return this.reply(route, 204)

    if (path === '/auth/v1/token') {
      const body = request.postDataJSON()
      return body.email === USER.email && body.password === USER.password
        ? this.reply(route, 200, this.session())
        : this.reply(route, 400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' })
    }
    if (path === '/auth/v1/signup') return this.reply(route, 200, this.session().user)
    if (path === '/auth/v1/user') return this.reply(route, 200, this.session().user)
    if (path === '/auth/v1/logout') return this.reply(route, 204)

    const table = path.replace('/rest/v1/', '')
    if (this.failures.has(`${method} ${table}`)) {
      return this.reply(route, 500, { message: 'Simulated server error', code: 'E2E' })
    }
    if (table === 'user_profiles') return this.reply(route, 200, { approval_status: this.approval })

    const rows = this.tables[table as Table]
    if (!rows) return this.reply(route, 404, { message: `Unknown table ${table}` })
    const id = Number(url.searchParams.get('id')?.replace('eq.', ''))

    switch (method) {
      case 'GET':
        return this.reply(route, 200, [...rows].sort((a, b) => b.id - a.id))
      case 'POST': {
        const incoming = [request.postDataJSON()].flat()
        for (const row of incoming) rows.push({ id: this.nextId++, ...row })
        return this.reply(route, 201)
      }
      case 'PATCH':
        Object.assign(rows.find(r => r.id === id) ?? {}, request.postDataJSON())
        return this.reply(route, 204)
      case 'DELETE':
        this.tables[table as Table] = rows.filter(r => r.id !== id)
        return this.reply(route, 204)
      default:
        return this.reply(route, 405)
    }
  }
}
