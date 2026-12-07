'use client'

import { useEffect, useState } from 'react'

import type { ApiReadOutcome } from './client.ts'
import type { ApiError } from './errors.ts'
import { PROBE_INTERVAL_MS } from './wake.ts'

/**
 * Keeps reading the API until it answers with data.
 *
 * The server render gave the screen its shell because the API went
 * silent (task 5.4). The browser takes over: it asks again every two
 * seconds, in the same rhythm the wake banner probes, until the services
 * answer with the body of the contract. A mapped error stops the asking
 * — the API is awake and has an opinion — and only silence keeps it.
 */

export type HydratingRead<T> = {
  /** The data, once the API answered with it. */
  readonly data: T | undefined
  /** The failure, when the API is awake and refuses. */
  readonly failure: ApiError | undefined
  /** True while the API has not answered with data yet. */
  readonly isHydrating: boolean
}

/**
 * Reads until the API answers.
 *
 * The reader must be stable across renders — the callers build it with
 * `useCallback` — so the loop is owned by the render that started it.
 * `resetKey` names the thing being read: a different beneficiary is a
 * different resource and starts a new wait.
 */
export const useHydratingRead = <T,>(
  read: () => Promise<ApiReadOutcome<T>>,
  resetKey: string,
): HydratingRead<T> => {
  const [data, setData] = useState<T | undefined>(undefined)
  const [failure, setFailure] = useState<ApiError | undefined>(undefined)
  const [seenKey, setSeenKey] = useState(resetKey)

  // A new resource is a new wait: the render adjusts the state before it
  // paints, exactly as React prescribes, instead of clearing it after.
  if (seenKey !== resetKey) {
    setSeenKey(resetKey)
    setData(undefined)
    setFailure(undefined)
  }

  useEffect(() => {
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined

    const ask = async () => {
      const outcome = await read()
      if (cancelled) {
        return
      }

      if (outcome.kind === 'data') {
        setData(outcome.data)
        return
      }

      if (outcome.kind === 'failure') {
        // The API is awake and said no: asking again would not change the
        // answer, so the failure is the state of the screen now.
        setFailure(outcome.failure)
        return
      }

      // Silence: the services are still waking. Ask again in two seconds.
      timer = setTimeout(() => void ask(), PROBE_INTERVAL_MS)
    }

    void ask()

    return () => {
      cancelled = true
      if (timer !== undefined) {
        clearTimeout(timer)
      }
    }
  }, [read, resetKey])

  return { data, failure, isHydrating: data === undefined && failure === undefined }
}