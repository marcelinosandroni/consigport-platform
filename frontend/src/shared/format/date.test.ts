import { describe, expect, it } from 'vitest'

import { formatDate, formatDateTime } from './date.ts'

describe('formatDate', () => {
  it('shows the calendar date in the language of the reader', () => {
    expect(formatDate('2026-12-05', 'en')).toBe('Dec 5, 2026')
    expect(formatDate('2026-12-05', 'pt-BR')).toMatch(/^5 de dez\.? de 2026$/)
  })

  it('keeps the day the Central meant', () => {
    // The date has no time and no zone: the day does not move with the clock.
    expect(formatDate('2026-01-01', 'en')).toBe('Jan 1, 2026')
  })

  it('returns an unknown date untouched', () => {
    expect(formatDate('not-a-date', 'pt-BR')).toBe('not-a-date')
  })
})

describe('formatDateTime', () => {
  it('shows the instant in the language and the zone of the reader', () => {
    // The formatter pins America/Sao_Paulo: the instant must carry that
    // offset, or the runner's clock would move the hour of the assertion.
    const instant = new Date('2026-11-28T15:30:00-03:00')

    expect(formatDateTime(instant.toISOString(), 'pt-BR')).toBe('28 de nov. de 2026, 15:30')
    expect(formatDateTime(instant.toISOString(), 'en')).toBe('Nov 28, 2026, 3:30 PM')
  })

  it('returns an unknown instant untouched', () => {
    expect(formatDateTime('not-an-instant', 'pt-BR')).toBe('not-an-instant')
  })
})
