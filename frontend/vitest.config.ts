import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      // Off by default: a plain `vitest run` stays fast. Enable with
      // `pnpm test:coverage` (CI) or `vitest run --coverage` (ad hoc).
      enabled: false,
      reporter: ['text', 'json-summary'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        // Test harness and the tests themselves.
        'src/test/**',
        '**/*.test.{ts,tsx}',
        '**/*.d.ts',
        // Documented tooling friction: this file has TS1005 syntax errors at
        // lines 220/245 (pre-existing, identical on a clean tree) that crash
        // the v8 remapper's parse step, so it cannot be instrumented at all.
        'src/features/portability/ui/portability-client.tsx',
        // Framework wiring/entry points: entry.browser/entry.rsc/entry.ssr,
        // request, error-boundary and navigation import virtual/framework
        // modules (`virtual:rsc:*`, nitro runtime) and are exercised only by
        // the real build + runtime server, never by a unit test. They hold
        // no unit-testable seam (81 uncovered branches, ~122 uncovered
        // lines) and would dilute the meaningful product-code gate.
        'src/framework/**',
      ],
    },
  },
})