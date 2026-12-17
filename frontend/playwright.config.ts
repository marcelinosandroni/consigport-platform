import { defineConfig, devices } from '@playwright/test'

/**
 * The end-to-end configuration.
 *
 * The suite runs against the production build served by `vite preview`: the
 * same artifact the container publishes. The API, the Central and the
 * PostgreSQL are started by the CI job — the suite only owns the browser and
 * the server of the interface.
 *
 * The stack is shared, so the tests run one at a time: the Central keeps the
 * state of the operation and a parallel flow would change what the other one
 * sees.
 */
export default defineConfig({
  testDir: './e2e',
  // production.spec.ts drives the PUBLIC stack (Vercel + Render URLs) and is
  // executed by the CD post-deploy smoke and the nightly production-watch
  // jobs, which use playwright.production.config.ts. It must NOT run here
  // against the local compose stack — those URLs are not localhost.
  testIgnore: ['**/production.spec.ts'],
  // The mock of the Central keeps the state of the operations in memory: two
  // flows at the same time would compete for the same beneficiary.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // The stack is cold when the suite starts: the first call to the Central
  // takes seconds while the JVM warms up.
  timeout: 120_000,
  expect: {
    timeout: 30_000,
  },
  reporter: process.env.CI
    ? [
        ['html', { open: 'never' }],
        ['list'],
      ]
    : [['list']],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5173',
    locale: 'pt-BR',
    // The proof of a failure is the trace, the screenshot and the video: the
    // three say what the browser saw when the test broke.
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    // PREFLIGHT: the visual evidence is read on Chromium AND Firefox, always
    // against the production build — never against `next dev`.
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    // DESIGN §4b: the mobile viewport is named, not approximated. 390×844 is
    // the iPhone 14 width — the geometric audit runs here, on the real
    // browser, not through device emulation that Firefox cannot honor.
    {
      name: 'mobile-390px',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
      },
    },
  ],
  // The interface is the production build: the suite starts the preview server
  // and waits for it to answer.
  // When `E2E_BASE_URL` points at an external environment (e.g. the DEV VM)
  // there is no local server to start: the browser navigates the URL directly.
  // Without the variable, the preview of the local build comes up as usual.
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: 'npm run preview -- --port 5173 --host 127.0.0.1 --strictPort',
        // O aviso de despertar (Render free tier) só existe com a flag ligada.
        env: { VITE_WAKE_ENABLED: 'true' },
        url: 'http://127.0.0.1:5173/',
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
      },
})
