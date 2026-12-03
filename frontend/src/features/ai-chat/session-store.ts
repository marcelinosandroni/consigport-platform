/**
 * The session of the chat: the beneficiary the reader is being assisted with,
 * and the operation currently in context (the one on the status/audit screen).
 *
 * The store lives in memory, per tab: it survives navigation between screens
 * and dies on reload. Nothing of it is written anywhere else.
 */

export type SessionContext = {
  readonly beneficiaryId?: string
  readonly operationId?: string
}

type Store = {
  beneficiaryId?: string
  operationId?: string
}

const initial: Store = {}

/**
 * The session of the chat, one per tab.
 *
 * The pages of the app own what is in context; the chat only reads it. When a
 * reader opens an operation, that operation becomes the current context of the
 * assistant: it answers about *that* operation, not just the latest one
 * (FR-04).
 */
export const sessionStore = {
  get(): SessionContext {
    return { ...initial }
  },

  set(next: Partial<Store>): void {
    Object.assign(initial, next)
  },

  setBeneficiaryId(beneficiaryId: string): void {
    initial.beneficiaryId = beneficiaryId
  },

  setCurrentOperationId(operationId: string): void {
    initial.operationId = operationId
  },

  clear(): void {
    initial.beneficiaryId = undefined
    initial.operationId = undefined
  },
}
