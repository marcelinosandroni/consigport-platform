import { afterEach, describe, expect, it } from 'vitest'

import { sessionStore } from './session-store.ts'

/**
 * The session of the chat: the beneficiary the reader is being assisted
 * with and the operation currently in context. The pages own what is in
 * context; the chat only reads it — and the store dies on reload, nothing
 * of it is written anywhere else.
 */

afterEach(() => {
  sessionStore.clear()
})

describe('sessionStore', () => {
  it('starts with no context', () => {
    expect(sessionStore.get()).toEqual({})
  })

  it('carries the beneficiary and the operation the pages set', () => {
    sessionStore.setBeneficiaryId('BEN-001')
    sessionStore.setCurrentOperationId('OP-1')

    expect(sessionStore.get()).toEqual({ beneficiaryId: 'BEN-001', operationId: 'OP-1' })
  })

  it('merges a partial context and keeps what it does not name', () => {
    sessionStore.set({ beneficiaryId: 'BEN-001' })
    sessionStore.set({ operationId: 'OP-2' })

    expect(sessionStore.get()).toEqual({ beneficiaryId: 'BEN-001', operationId: 'OP-2' })
  })

  it('forgets everything when the tab is closed', () => {
    sessionStore.setBeneficiaryId('BEN-001')
    sessionStore.setCurrentOperationId('OP-1')

    sessionStore.clear()

    expect(sessionStore.get()).toEqual({})
  })
})