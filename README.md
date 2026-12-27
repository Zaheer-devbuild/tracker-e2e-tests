# Tracker E2E tests

Playwright + TypeScript tests for [tracker.zaheerakhter.com](https://tracker.zaheerakhter.com),
an earnings and expense tracker built with React and Supabase.

## Run
    npm ci
    npx playwright install chromium   # first time only
    npm test                          # full suite, no password needed
    npm run test:smoke                # quick critical paths
    npm run report                    # open the HTML report

By default the tests load the deployed app and answer its database and login
calls with an in-memory fake, so real data is never touched. To test local code
instead: `APP_DIR=../earnings-expense-tracker npm test`

## Real backend
    cp .env.e2e.example .env.e2e.local   # add a TEST account
    npm run test:live

The live smoke test only reads. The write test runs only with
`E2E_ALLOW_WRITES=true`, and it deletes the record it creates.

## Design
- **Two layers:** a fast, repeatable suite with an in-memory fake of Supabase,
  and a small live suite that proves the real site works.
- **Page objects and fixtures:** every test starts with its own data.
- **Data-driven tests** for money calculations; a frozen clock for date reports.
- **Accessibility** checks with axe (WCAG 2.x A and AA).
- **CI:** GitHub Actions runs the faked-backend suite on every push.

## Not covered
The fake database cannot test Supabase row-level security, sign-up emails,
the PWA service worker, or browsers other than Chromium.

## Findings
| ID | Problem | Where |
|----|---------|-------|
| BUG-1 | "Recent Airtasker Jobs" shows the oldest five jobs, not the newest | Dashboard.tsx |
| BUG-2 | A failed data migration stays on "Preparing your data..." with no Retry | App.tsx |
| BUG-3 | Inputs have no linked labels | Expenses.tsx |
| A11Y-1 | Low colour contrast | Uber, Didi, Other Earnings, Reports |
| A11Y-2 | Dropdowns without an accessible name | Expenses, Reports |

To check: the Dashboard counts "Personal" expenses but Reports leaves them out.
Is that intended?
