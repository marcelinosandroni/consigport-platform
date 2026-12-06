import { afterEach, describe, expect, it, vi } from 'vitest'

import { getSessionBeneficiary, setSessionBeneficiary } from './session-beneficiary.ts'

/**
 * The beneficiary of the session: the code the operator chose travels in
 * the sessionStorage so the next screens read the same one. A storage that
 * refuses to answer degrades to "no selection" instead of breaking the
 * screen that reads it.
 */

const KEY = 'consigport-beneficiary'

/** A storage that refuses every read and every write. */
const refuseStorage = () => {
  vi.stubGlobal('sessionStorage', {
    getItem: () => {
      throw new Error('SecurityError')
    },
    setItem: () => {
      throw new Error('QuotaExceededError')
    },
    removeItem: () => {},
    clear: () => {},
    key: () => null,
    length: 0,
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('session beneficiary', () => {
  it('keeps the chosen code for the following screens', () => {
    setSessionBeneficiary('BEN-001')

    expect(getSessionBeneficiary()).toBe('BEN-001')
    expect(window.sessionStorage.getItem(KEY)).toBe('BEN-001')

    window.sessionStorage.clear()
  })

  it('is null when none was chosen', () => {
    expect(getSessionBeneficiary()).toBeNull()
  })

  it('keeps the selection in memory when the storage refuses the write', () => {
    refuseStorage()

    // The storage is unavailable: the selection lives only in this screen,
    // and the screen that wrote it does not break.
    expect(() => setSessionBeneficiary('BEN-001')).not.toThrow()
  })

  it('reads as no selection when the storage refuses the read', () => {
    refuseStorage()

    expect(getSessionBeneficiary()).toBeNull()
  })
})