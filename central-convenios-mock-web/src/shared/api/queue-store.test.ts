import { describe, expect, it } from 'vitest'

import { serverQueueEntries } from './queue-store.ts'

/**
 * The snapshot the server renders: an empty queue, no window to read. The
 * server render of the form must not pretend a submission is waiting.
 */

describe('serverQueueEntries', () => {
  it('renders an empty queue on the server', () => {
    expect(serverQueueEntries()).toEqual([])
  })
})