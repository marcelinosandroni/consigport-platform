import { describe, expect, it } from 'vitest'

import { statusLabelKey, statusTone } from './status.ts'

/**
 * The status vocabulary of the platform: the tone is the same everywhere,
 * the label belongs to the feature. A status the platform does not know
 * keeps the badge quiet and shows the raw state instead of an invented
 * label — the test proves both halves of that rule.
 */

describe('statusTone', () => {
  it('paints each status of the vocabulary', () => {
    expect(statusTone('OPEN')).toBe('success')
    expect(statusTone('CLOSED')).toBe('neutral')
    expect(statusTone('CREATED')).toBe('progress')
    expect(statusTone('PENDING')).toBe('progress')
    expect(statusTone('CONFIRMED')).toBe('progress')
    expect(statusTone('COMPLETED')).toBe('success')
    expect(statusTone('REJECTED')).toBe('error')
    expect(statusTone('INTEGRATION_ERROR')).toBe('error')
  })

  it('stays neutral for a status the platform does not know', () => {
    expect(statusTone('SOME_NEW_STATUS')).toBe('neutral')
  })
})

describe('statusLabelKey', () => {
  it('names the catalog key of each status', () => {
    expect(statusLabelKey('OPEN')).toBe('agenda.statusOpen')
    expect(statusLabelKey('COMPLETED')).toBe('operations.completed')
  })

  it('has no key for a status the platform does not know', () => {
    expect(statusLabelKey('SOME_NEW_STATUS')).toBeUndefined()
  })
})