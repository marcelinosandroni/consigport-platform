import { defineConfig, devices } from '@playwright/test'

/**
 * The end-to-end configuration of the DEPLOYED production.
 *
 * A separate config on purpose: this suite drives the public URLs and owns no
 * server — the local config boots the vite preview and the compose stack,
 * which have nothing to do with what the deploy published. The job in the CD
 * (and the nightly watch) runs it after the deploy finishes.
 */
export default defineConfig({
  testDir: './e2e',
  testMatch: 'production.spec.ts',
  // The suite walks the public stack: one browser at a time, the way the suite
  // of the contract does, so a shared demo beneficiary is not raced.
  fullyParallel: false,
  workers: 1,
  forbidOnly: true,
  // The free plan sleeps between runs: a boot costs up to two minutes.
  retries: process.env.CI ? 2 : 0,
  timeout: 300_000,
  expect: {
    timeout: 60_000,
  },
  reporter: process.env.CI
    ? [
        ['html', { open: 'never' }],
        ['list'],
      ]
    : [['list']],
  use: {
    baseURL: process.env.E2E_PRODUCTION_FRONT_URL ?? 'https://consigport.vercel.app',
    locale: 'pt-BR',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'production',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
})
