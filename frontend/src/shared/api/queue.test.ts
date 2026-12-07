import { describe, expect, it } from 'vitest'

import {
  QUEUE_KEY,
  dequeueSubmission,
  enqueueSubmission,
  readQueue,
  type QueuedSubmission,
} from './queue.ts'
import type { WakeStorage } from './wake.ts'

/** A storage that remembers nothing it was not given. */
const fakeStorage = (initial: string | null = null): WakeStorage & { read: () => string | null } => {
  const values = new Map<string, string>()
  if (initial !== null) {
    values.set(QUEUE_KEY, initial)
  }

  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value)
    },
    read: () => values.get(QUEUE_KEY) ?? null,
  }
}

const submission = (overrides: Partial<QueuedSubmission> = {}): QueuedSubmission => ({
  key: 'not-a-real-key',
  queuedAt: '2026-11-28T10:00:00Z',
  beneficiaryId: 'BEN-001',
  agreementId: 'AGR-001',
  installmentIds: ['PAR-001', 'PAR-002'],
  assigneeCreditor: 'ConsigPort',
  receivingAccount: { bank: '001', branch: '1234', account: '56789-0' },
  locale: 'pt-BR',
  ...overrides,
})

describe('readQueue', () => {
  it('is empty without a storage', () => {
    expect(readQueue(null)).toEqual([])
  })

  it('is empty when nothing was queued', () => {
    expect(readQueue(fakeStorage())).toEqual([])
  })

  it('reads the submissions it wrote', () => {
    const storage = fakeStorage()

    enqueueSubmission(storage, submission())

    expect(readQueue(storage)).toEqual([submission()])
  })

  it('is empty when the payload is not the queue', () => {
    expect(readQueue(fakeStorage('not json'))).toEqual([])
    expect(readQueue(fakeStorage('{"submissions":[]}'))).toEqual([])
  })

  it('drops an entry that is not a submission', () => {
    const storage = fakeStorage()

    storage.setItem(QUEUE_KEY, JSON.stringify([submission(), { key: 'no-payload' }]))

    expect(readQueue(storage)).toEqual([submission()])
  })

  it('drops an entry that is not an object at all', () => {
    const storage = fakeStorage()

    storage.setItem(QUEUE_KEY, JSON.stringify([submission(), null, 42]))

    expect(readQueue(storage)).toEqual([submission()])
  })
})

describe('enqueueSubmission', () => {
  it('writes the submission to the versioned key', () => {
    const storage = fakeStorage()

    enqueueSubmission(storage, submission())

    expect(storage.read()).toBe(JSON.stringify([submission()]))
  })

  it('keeps one entry per attempt — the key names the retry', () => {
    const storage = fakeStorage()

    enqueueSubmission(storage, submission())
    enqueueSubmission(storage, submission({ queuedAt: '2026-11-28T10:00:05Z' }))

    expect(readQueue(storage)).toHaveLength(1)
    expect(readQueue(storage)[0]?.queuedAt).toBe('2026-11-28T10:00:05Z')
  })

  it('keeps at most five submissions', () => {
    const storage = fakeStorage()

    for (let index = 0; index < 7; index += 1) {
      enqueueSubmission(storage, submission({ key: `key-${index}` }))
    }

    expect(readQueue(storage).map((entry) => entry.key)).toEqual([
      'key-2',
      'key-3',
      'key-4',
      'key-5',
      'key-6',
    ])
  })

  it('survives a storage that refuses the write', () => {
    const storage: WakeStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    }

    expect(() => enqueueSubmission(storage, submission())).not.toThrow()
  })
})

describe('dequeueSubmission', () => {
  it('takes the entry out and keeps the others', () => {
    const storage = fakeStorage()

    enqueueSubmission(storage, submission({ key: 'first' }))
    enqueueSubmission(storage, submission({ key: 'second' }))

    expect(dequeueSubmission(storage, 'first')).toEqual([submission({ key: 'second' })])
    expect(readQueue(storage)).toHaveLength(1)
  })

  it('stays empty and honest without a storage', () => {
    expect(dequeueSubmission(null, 'first')).toEqual([])
  })
})

