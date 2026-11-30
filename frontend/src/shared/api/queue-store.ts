'use client'

import { useEffect, useSyncExternalStore } from 'react'

import {
  dequeueSubmission,
  enqueueSubmission,
  readQueue,
  type QueuedSubmission,
} from './queue.ts'
import { browserStorage, type WakeStorage } from './wake.ts'

/**
 * The queue as the browser holds it.
 *
 * `queue.ts` is pure — storage in, storage out. This module is the half
 * that lives in the tab: it owns the `localStorage` of the queue, keeps a
 * snapshot React can subscribe to, and notifies the listeners on every
 * write. The island reads the queue through `useSyncExternalStore`
 * instead of keeping a second copy of the truth in component state.
 */

let storage: WakeStorage | null | undefined
let snapshot: readonly QueuedSubmission[] = []

const listeners = new Set<() => void>()

/** The storage of the queue, read once — the server has none. */
const ownedStorage = (): WakeStorage | null => {
  if (storage === undefined) {
    storage = browserStorage()
    snapshot = readQueue(storage)
  }
  return storage
}

/** The keys the queue holds, in order: the identity of the snapshot. */
const keysOf = (entries: readonly QueuedSubmission[]): string =>
  entries.map((entry) => entry.key).join(',')

const commit = (next: readonly QueuedSubmission[]): void => {
  snapshot = next
  for (const listener of [...listeners]) {
    listener()
  }
}

/** The queue of the tab. The reference is stable between writes. */
export const queueEntries = (): readonly QueuedSubmission[] => {
  ownedStorage()
  return snapshot
}

/** The snapshot the server renders: an empty queue, no window to read. */
export const serverQueueEntries = (): readonly QueuedSubmission[] => []

/** Subscribes React to the queue; the unsubscribe is returned. */
export const subscribeQueue = (listener: () => void): (() => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Queues a submission for the next wake. */
export const queueSubmission = (submission: QueuedSubmission): void => {
  commit(enqueueSubmission(ownedStorage(), submission))
}

/** Takes a submission out of the queue — the retry is over. */
export const unqueueSubmission = (key: string): void => {
  commit(dequeueSubmission(ownedStorage(), key))
}

/** The queue as React state: read, and re-read on every write. */
export const useQueue = (): readonly QueuedSubmission[] => {
  const entries = useSyncExternalStore(subscribeQueue, queueEntries, serverQueueEntries)

  // The tab may have written the queue before the island mounted — a
  // submission queued by an earlier visit: the snapshot follows the
  // storage on the first render of the tab.
  useEffect(() => {
    const current = readQueue(ownedStorage())
    if (keysOf(current) !== keysOf(snapshot)) {
      commit(current)
    }
  }, [])

  return entries
}