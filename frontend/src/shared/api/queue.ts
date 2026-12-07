/**
 * The queue of submissions made while the services are asleep.
 *
 * The free plan of Render puts the API to sleep. An action attempted
 * against a sleeping service fails with silence — a timeout, not a
 * refusal — and the submission would be lost. The queue is the promise
 * that it is not: the submission is persisted in `localStorage`, and
 * exactly once per wake it is sent again. The idempotency key it carries
 * is the same one the failed attempt carried, so the backend — which
 * already protects every write with that key — sees a retry, not a
 * duplicate.
 *
 * Every function here is pure and takes its storage as a parameter: the
 * tests hand a fake, the browser hands `localStorage`, and no window and
 * no clock is needed to prove the rule.
 */

import type { SupportedLocale } from '../i18n/locales.ts'
import type { WakeStorage } from './wake.ts'

/**
 * The versioned key of the queue in `localStorage`.
 *
 * The version rides in the key, as it does in the wake history: a shape
 * change starts an empty queue instead of reading a past it does not
 * understand.
 */
export const QUEUE_KEY = 'consigport.queue.v1'

/** How many submissions the queue keeps at most. */
export const QUEUE_SIZE = 5

/** A submission waiting for the services to wake up. */
export type QueuedSubmission = {
  /** The `Idempotency-Key` of the attempt: the retry is the same attempt. */
  readonly key: string
  readonly queuedAt: string
  readonly beneficiaryId: string
  readonly agreementId: string
  readonly installmentIds: readonly string[]
  readonly assigneeCreditor: string
  readonly receivingAccount: {
    readonly bank: string
    readonly branch: string
    readonly account: string
  }
  readonly locale: SupportedLocale
}

/**
 * Reads the persisted queue.
 *
 * A broken or foreign payload is not a submission: the queue comes back
 * empty rather than replaying something nobody wrote.
 */
export const readQueue = (storage: WakeStorage | null): readonly QueuedSubmission[] => {
  if (storage === null) {
    return []
  }

  let payload: unknown
  try {
    payload = JSON.parse(storage.getItem(QUEUE_KEY) ?? 'null')
  } catch {
    return []
  }

  if (!Array.isArray(payload)) {
    return []
  }

  return payload.filter(isQueuedSubmission).slice(0, QUEUE_SIZE)
}

/**
 * Queues a submission for the next wake.
 *
 * The key of the attempt names the entry: a second attempt of the same
 * payload keeps one entry — and one retry — instead of piling up.
 */
export const enqueueSubmission = (
  storage: WakeStorage | null,
  submission: QueuedSubmission,
): readonly QueuedSubmission[] => {
  const current = readQueue(storage)
  const next = [
    ...current.filter((entry) => entry.key !== submission.key),
    submission,
  ].slice(-QUEUE_SIZE)

  writeQueue(storage, next)
  return next
}

/** Takes a submission out of the queue — the retry is over. */
export const dequeueSubmission = (
  storage: WakeStorage | null,
  key: string,
): readonly QueuedSubmission[] => {
  const next = readQueue(storage).filter((entry) => entry.key !== key)

  writeQueue(storage, next)
  return next
}

/**
 * Persists the queue as it is.
 *
 * The reader of the browser and the test hand the storage; a full or
 * blocked one keeps the session honest — the queue is lost for this
 * session instead of breaking the screen.
 */
export const writeQueue = (storage: WakeStorage | null, entries: readonly QueuedSubmission[]): void => {
  if (storage === null) {
    return
  }

  try {
    storage.setItem(QUEUE_KEY, JSON.stringify(entries))
  } catch {
    // A full or blocked storage keeps the session honest: the queue is
    // lost for this session instead of breaking the screen.
  }
}

/** The shape a persisted entry must have, beyond doubt. */
const isQueuedSubmission = (value: unknown): value is QueuedSubmission => {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const entry = value as Partial<QueuedSubmission>
  const account = entry.receivingAccount

  return (
    typeof entry.key === 'string' &&
    entry.key.length > 0 &&
    typeof entry.queuedAt === 'string' &&
    typeof entry.beneficiaryId === 'string' &&
    typeof entry.agreementId === 'string' &&
    Array.isArray(entry.installmentIds) &&
    typeof entry.assigneeCreditor === 'string' &&
    typeof entry.locale === 'string' &&
    typeof account === 'object' &&
    account !== null &&
    typeof account.bank === 'string' &&
    typeof account.branch === 'string' &&
    typeof account.account === 'string'
  )
}