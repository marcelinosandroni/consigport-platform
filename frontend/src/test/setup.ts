import '@testing-library/jest-dom/vitest'
import { afterAll, beforeAll, vi } from 'vitest'

// The fixtures and the mocked API seed are anchored to late November 2026,
// while "Minhas operações" defaults to the "last 30 days" filter. Pin the
// wall clock (Date only — real timers stay real) so the suite does not turn
// red merely because the calendar moved past the fixtures.
const FROZEN_NOW = new Date('2026-12-10T12:00:00Z')

beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(FROZEN_NOW)
})

afterAll(() => {
  vi.useRealTimers()
})
