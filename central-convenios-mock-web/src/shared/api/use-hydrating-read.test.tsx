import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { readApi } from './client.ts'
import { useHydratingRead } from './use-hydrating-read.ts'

/**
 * The asking that survives the silence.
 *
 * The server render drew the shell because the API went silent; the
 * browser keeps asking until the services answer. The clock is fake and
 * the answers are a script: the rule under test is the schedule — how
 * often it asks, when it stops, and what wakes a new wait.
 */

type Answer = { readonly data: string } | { readonly error: unknown } | 'silence'

/**
 * A reader that answers what the script says, in order.
 *
 * The reader is built once and handed to the hook: its identity never
 * changes, exactly as the islands that build it with `useCallback` promise.
 */
const scriptedReader = (answers: Answer[], onCall?: () => void) => () => {
  onCall?.()
  const answer = answers.shift() ?? { data: 'late' }

  if (answer === 'silence') {
    return readApi<string>(async () => {
      throw new TypeError('fetch failed')
    })
  }

  if ('error' in answer) {
    return readApi<string>(async () => ({ error: answer.error }))
  }

  return readApi<string>(async () => ({ data: answer.data }))
}

/** Flushes the promises and the renders the fake clock schedules. */
const settle = async (milliseconds = 0) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(milliseconds)
  })
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('useHydratingRead', () => {
  it('keeps asking while the API is silent', async () => {
    let calls = 0
    const read = scriptedReader(
      ['silence', 'silence', { data: 'agenda' }],
      () => {
        calls += 1
      },
    )
    const { result } = renderHook(() => useHydratingRead(read, 'BEN-001'))

    await settle()
    expect(result.current.isHydrating).toBe(true)
    expect(calls).toBe(1)

    await settle(2000)
    expect(result.current.isHydrating).toBe(true)
    expect(calls).toBe(2)

    // The third ask is answered: the wait is over.
    await settle(2000)
    expect(result.current).toMatchObject({ data: 'agenda', failure: undefined, isHydrating: false })
    expect(calls).toBe(3)
  })

  it('stops asking and names the failure when the API wakes up and refuses', async () => {
    let calls = 0
    const failure = { code: 'BENEFICIARY_NOT_FOUND', message: 'A Central não conhece o beneficiário.' }
    const read = scriptedReader(
      [{ error: failure }],
      () => {
        calls += 1
      },
    )
    const { result } = renderHook(() => useHydratingRead(read, 'BEN-001'))

    await settle()
    await settle(30_000)

    expect(calls).toBe(1)
    expect(result.current.data).toBeUndefined()
    expect(result.current.failure).toMatchObject({ code: 'BENEFICIARY_NOT_FOUND' })
    expect(result.current.isHydrating).toBe(false)
  })

  it('starts a new wait when the resource changes', async () => {
    const answers: Answer[] = [{ data: 'first' }]
    const read = scriptedReader(answers)
    const { result, rerender } = renderHook(
      ({ key }: { key: string }) => useHydratingRead(read, key),
      { initialProps: { key: 'BEN-001' } },
    )

    await settle()
    expect(result.current.data).toBe('first')

    // Another beneficiary is another resource: the wait starts over.
    answers.push({ data: 'second' })
    rerender({ key: 'BEN-002' })

    expect(result.current.data).toBeUndefined()

    await settle()
    expect(result.current.data).toBe('second')
  })
})