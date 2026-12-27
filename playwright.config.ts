import { existsSync } from 'node:fs'
import { defineConfig, devices } from '@playwright/test'

// Secrets live in .env.e2e.local, which Git ignores
if (existsSync('.env.e2e.local')) process.loadEnvFile('.env.e2e.local')

// Set APP_DIR to the app's folder to test your local code instead of the deployed site
const appDir = process.env.APP_DIR
const baseURL = appDir
  ? 'http://127.0.0.1:5199'
  : (process.env.E2E_BASE_URL || 'https://tracker.zaheerakhter.com')
const live = process.env.E2E_TARGET === 'live'

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: live || process.env.CI ? 1 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    locale: 'en-AU',
    timezoneId: 'Australia/Sydney',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // The app is a PWA; a service worker would hide requests from the tests
    serviceWorkers: 'block',
  },
  projects: live
    ? [
        { name: 'setup', testMatch: 'live/auth.setup.ts' },
        {
          name: 'live',
          testMatch: 'live/**/*.spec.ts',
          dependencies: ['setup'],
          use: { ...devices['Desktop Chrome'], storageState: 'playwright/.auth/user.json' },
        },
      ]
    : [
        { name: 'desktop', testMatch: 'mocked/**/*.spec.ts', use: { ...devices['Desktop Chrome'] } },
        { name: 'mobile', testMatch: 'mocked/**/*.spec.ts', grep: /@mobile/, use: { ...devices['Pixel 7'] } },
      ],
  webServer: appDir
    ? {
        command: 'npx vite --host 127.0.0.1 --port 5199 --strictPort',
        cwd: appDir,
        url: baseURL,
        env: {
          VITE_SUPABASE_URL: 'https://e2e.supabase.test',
          VITE_SUPABASE_PUBLISHABLE_KEY: 'e2e-fake-key',
        },
      }
    : undefined,
})
