'use client'

import { useEffect, useMemo, useRef, useState } from 'react'

import { probeWake } from './health.ts'
import {
  PROBE_INTERVAL_MS,
  browserStorage,
  classifyWake,
  recordWakeDuration,
  type WakeState,
} from './wake.ts'
import { useLocale } from '../i18n/provider.tsx'

/**
 * The wake of the services, observed.
 *
 * The loop that asks the API if it is awake lives here, once: the banner
 * shows it (task 5.2) and the queue of submissions waits on it (task
 * 5.5). The first probe is still in flight until an answer arrives —
 * that is the `probing` state, and nothing is said while it holds.
 */

/** How often the progress bar is redrawn while the wake runs. */
export const PROGRESS_TICK_MS = 1000

export type WakeProbeState = 'probing' | WakeState

export type WakeProbe = {
  readonly state: WakeProbeState
  /** How long this wait has run, redrawn every second. */
  readonly elapsedMs: number
  /** Starts a new wait, right now. */
  readonly retry: () => void
}

export const useWakeProbe = (): WakeProbe => {
  const { locale } = useLocale()
  const storage = useMemo(() => browserStorage(), [])

  const [state, setState] = useState<WakeProbeState>('probing')
  /** The number of probing runs: a retry starts a new one. */
  const [runId, setRunId] = useState(0)
  const failures = useRef(0)
  const startedAt = useRef(0)
  const [elapsedMs, setElapsedMs] = useState(0)

  // The heartbeat of the bar: visible, and silent. The live region of the
  // banner speaks the state; the bar just moves.
  useEffect(() => {
    if (state !== 'waking') {
      return
    }

    const tick = setInterval(() => setElapsedMs(Date.now() - startedAt.current), PROGRESS_TICK_MS)
    return () => clearInterval(tick)
  }, [state])

  // The probe loop. It asks once when the observer mounts, and again every
  // two seconds while the services have not answered — and stops asking
  // the moment they do. A retry starts a new run.
  useEffect(() => {
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined

    // The measure of this wake starts when the first probe leaves, not
    // when the component happens to render.
    if (startedAt.current === 0) {
      startedAt.current = Date.now()
    }

    const run = async () => {
      const outcome = await probeWake({ locale })
      if (cancelled) {
        return
      }

      if (outcome === 'asleep') {
        failures.current += 1
        const next = classifyWake(failures.current)
        setState(next)

        // A failure past the limit is a decision, not a wait: the loop
        // stops and the caller offers the retry.
        if (next !== 'down') {
          timer = setTimeout(() => void run(), PROBE_INTERVAL_MS)
        }
        return
      }

      if (failures.current > 0) {
        // The wake is measured, not guessed: the duration of this one
        // joins the history the next estimate reads.
        recordWakeDuration(storage, Date.now() - startedAt.current)
      }
      failures.current = 0
      setState('awake')
    }

    void run()

    return () => {
      cancelled = true
      if (timer !== undefined) {
        clearTimeout(timer)
      }
    }
  }, [locale, runId, storage])

  const retry = () => {
    failures.current = 0
    startedAt.current = Date.now()
    setElapsedMs(0)
    setRunId((current) => current + 1)
  }

  return { state, elapsedMs, retry }
}