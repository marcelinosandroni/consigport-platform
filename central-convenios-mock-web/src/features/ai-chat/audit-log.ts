/**
 * The audit trail of the conversation: every turn the reader and the
 * assistant take, registered in memory for the tab.
 *
 * The chat is read-only and never mutates banking data, but what it says is
 * still part of the operation's evidence: the conversation is registered for
 * audit exactly as the screen flows are. It lives in memory and survives
 * navigation (FR-09); it is not persisted across reloads and nothing of it is
 * sent anywhere the app does not already send.
 */

export type AuditEntry = {
  readonly id: string
  readonly timestamp: string
  /** 'user' wrote it, 'assistant' answered it, 'system' notes a state change. */
  readonly direction: 'user' | 'assistant' | 'system'
  readonly text: string
  /** The protocol the turn is about, when there is one. */
  readonly protocol?: string
  /** The data sources the answer cited, when there are any. */
  readonly sources: readonly string[]
}

type Entry = AuditEntry & { readonly kind: AuditEntry['direction'] }

const entries: Entry[] = []

const now = (): string => new Date().toISOString()

/**
 * Appends a turn to the trail of the conversation.
 */
export const appendAuditEntry = (input: {
  readonly direction: AuditEntry['direction']
  readonly text: string
  readonly protocol?: string
  readonly sources?: readonly string[]
}): AuditEntry => {
  const entry: Entry = {
    id: crypto.randomUUID(),
    timestamp: now(),
    kind: input.direction,
    direction: input.direction,
    text: input.text,
    protocol: input.protocol,
    sources: input.sources ?? [],
  }
  entries.push(entry)
  return entry
}

/** Every turn recorded so far, oldest first. */
export const getAuditEntries = (): readonly AuditEntry[] => [...entries]

/** Empties the trail: a new tab starts with nothing recorded. */
export const clearAuditEntries = (): void => {
  entries.length = 0
}

/** How many turns the trail holds. */
export const auditEntryCount = (): number => entries.length
