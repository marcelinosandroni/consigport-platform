import { defineConfig, devices } from '@playwright/test'

/**
 * The panel E2E runs against the production build served by `vite preview`.
 * The mock API is started by the CI job (or by the developer) on 8081; the
 * preview proxy forwards `/_panel`, `/_admin` and `/autorizacoes` to it.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: process.env.CI
    ? [
        ['html', { open: 'never' }],
        ['list'],
      ]
    : [['list']],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5174',
    locale: 'pt-BR',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'pnpm exec vite preview --port 5174 --host 127.0.0.1 --strictPort',
    url: 'http://127.0.0.1:5174/',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
})
