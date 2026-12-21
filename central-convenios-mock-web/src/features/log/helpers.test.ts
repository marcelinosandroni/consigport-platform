import { describe, expect, it } from 'vitest'
import { statusVariant, statusLabel, timeOf } from './helpers'

describe('statusVariant', () => {
  it('classifica 2xx como ok', () => {
    expect(statusVariant(200)).toBe('ok')
  })
  it('classifica 4xx como warn', () => {
    expect(statusVariant(404)).toBe('warn')
  })
  it('classifica 5xx como bad', () => {
    expect(statusVariant(500)).toBe('bad')
  })
  it('outras classes como neutral', () => {
    expect(statusVariant(304)).toBe('neutral')
  })
})

describe('statusLabel', () => {
  it('rotula classes de status', () => {
    expect(statusLabel(200)).toBe('2xx')
    expect(statusLabel(500)).toBe('5xx')
    expect(statusLabel(404)).toBe('4xx')
  })
})

describe('timeOf', () => {
  it('formata o carimbo em hh:mm:ss', () => {
    expect(timeOf('2026-12-03T22:00:00Z')).toMatch(/\d{2}:\d{2}:\d{2}/)
  })
})
