/**
 * The wake of the services, as the interface learns it.
 *
 * The free plan of Render puts the API to sleep; the product treats the
 * wake as a feature: it warns, it estimates how long the wait will be and
 * remembers how long the last wakes took. Every function here is pure and
 * takes its storage as a parameter — the tests hand a fake, the browser
 * hands `localStorage` — so no clock and no window is needed to test the
 * rule.
 */

/** The three states the services can be in, as far as the reader cares. */
export type WakeState = 'awake' | 'waking' | 'down'

/**
 * The versioned key of the wake history in `localStorage`.
 *
 * The version is part of the key, not of the value: when the shape of the
 * history changes, the new key starts empty instead of reading a past it
 * does not understand.
 */
export const WAKE_HISTORY_KEY = 'consigport.wake.history.v1'

/** How many wakes the history remembers — the last five, no more. */
export const WAKE_HISTORY_SIZE = 5

/** The learned estimate never leaves this corridor, in either direction. */
export const WAKE_ETA_MIN_MS = 15_000
export const WAKE_ETA_MAX_MS = 90_000

/** Without history the wait is announced as 60 seconds, said out loud. */
export const WAKE_ETA_FALLBACK_MS = 60_000

/**
 * How long a health probe waits for an answer.
 *
 * A sleeping service does not refuse the connection — it never answers.
 * Two seconds is short enough to keep the screen honest and long enough
 * for a warm service to say hello.
 */
export const PROBE_TIMEOUT_MS = 2_000

/** How often the probe asks again while the services are waking. */
export const PROBE_INTERVAL_MS = 2_000

/**
 * How many unanswered probes turn "waking" into "down".
 *
 * One unanswered probe is a wake in progress; a long silence is a
 * failure, and a failure offers a retry instead of an eternal bar.
 *
 * Render's free tier can take two minutes or more to cold-start a
 * service: thirty probes (one minute) is not enough. Seventy-five keeps
 * the banner honest for about two and a half minutes, and the reader
 * always gets a retry button if the service never comes back.
 */
export const DOWN_AFTER_FAILURES = 75

/** The pair of reads and writes the history needs. */
export type WakeStorage = {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
}

/** The durations of the last wakes, oldest first, in milliseconds. */
export type WakeHistory = readonly number[]

/** The estimate: how long, and whether it was learned or declared. */
export type WakeEstimate = {
  readonly etaMs: number
  readonly learned: boolean
}

/**
 * Reads `localStorage` when there is one.
 *
 * The module is used by the browser and by Server Components alike; on the
 * server there is no storage, and no history either — the caller decides
 * what an absent history means with {@link estimateWake}.
 */
export const browserStorage = (): WakeStorage | null =>
  typeof globalThis.localStorage === 'undefined' ? null : globalThis.localStorage

/**
 * Reads the remembered durations of the last wakes.
 *
 * A broken or foreign payload is not a wake: the history comes back empty
 * and the estimate falls back to the declared 60 s.
 */
export const readWakeHistory = (storage: WakeStorage | null): WakeHistory => {
  if (storage === null) {
    return []
  }

  let payload: unknown
  try {
    payload = JSON.parse(storage.getItem(WAKE_HISTORY_KEY) ?? 'null')
  } catch {
    return []
  }

  if (!Array.isArray(payload)) {
    return []
  }

  return payload
    .filter((entry): entry is number => typeof entry === 'number' && Number.isFinite(entry) && entry > 0)
    .slice(-WAKE_HISTORY_SIZE)
}

/**
 * Remembers the duration of a wake that just finished.
 *
 * A duration that is not a positive number — a clock that went backwards,
 * a probe that answered in no time — is not a measurement and is not
 * stored. The history keeps the last {@link WAKE_HISTORY_SIZE} wakes.
 */
export const recordWakeDuration = (storage: WakeStorage | null, durationMs: number): WakeHistory => {
  const history = readWakeHistory(storage)

  // Without a storage there is nothing to remember: the history the
  // caller holds is the one that stays.
  if (storage === null || !Number.isFinite(durationMs) || durationMs <= 0) {
    return history
  }

  const next = [...history, durationMs].slice(-WAKE_HISTORY_SIZE)

  if (storage !== null) {
    try {
      storage.setItem(WAKE_HISTORY_KEY, JSON.stringify(next))
    } catch {
      // A full or blocked storage keeps the session honest: the estimate
      // falls back to the declared value instead of breaking the banner.
    }
  }

  return next
}

/** The estimate, clamped to the corridor the product declares. */
export const estimateWake = (history: WakeHistory): WakeEstimate => {
  if (history.length === 0) {
    return { etaMs: WAKE_ETA_FALLBACK_MS, learned: false }
  }

  const total = history.reduce((sum, duration) => sum + duration, 0)
  const average = total / history.length

  return {
    etaMs: clampEta(average),
    learned: true,
  }
}

/** The estimate of a wait of `etaMs`, clamped to the declared corridor. */
export const clampEta = (etaMs: number): number => Math.min(WAKE_ETA_MAX_MS, Math.max(WAKE_ETA_MIN_MS, etaMs))

/**
 * The progress of the wake, from 0 to 1.
 *
 * The bar is recalibrated by the time that actually passed: the estimate
 * says the rhythm, the clock says the truth. A wake that outgrew its
 * estimate stops at the end of the bar instead of shooting past it.
 */
export const wakeProgress = (elapsedMs: number, etaMs: number): number => {
  if (!Number.isFinite(elapsedMs) || !Number.isFinite(etaMs) || etaMs <= 0) {
    return 0
  }

  return Math.min(1, Math.max(0, elapsedMs / etaMs))
}

/**
 * The state the services are in, from the probes that went unanswered.
 *
 * No failure is "awake"; a failure below the limit is a wake in progress;
 * silence past the limit is a failure — and a failure offers a retry.
 */
export const classifyWake = (consecutiveFailures: number, limit: number = DOWN_AFTER_FAILURES): WakeState => {
  if (consecutiveFailures <= 0) {
    return 'awake'
  }

  return consecutiveFailures >= limit ? 'down' : 'waking'
}

/** How many seconds a duration of milliseconds is, as the screen says it. */
export const secondsOf = (durationMs: number): number => Math.round(durationMs / 1000)