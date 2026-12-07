import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  DOWN_AFTER_FAILURES,
  WAKE_ETA_FALLBACK_MS,
  WAKE_ETA_MAX_MS,
  WAKE_ETA_MIN_MS,
  WAKE_HISTORY_KEY,
  WAKE_HISTORY_SIZE,
  browserStorage,
  classifyWake,
  clampEta,
  estimateWake,
  readWakeHistory,
  recordWakeDuration,
  secondsOf,
  wakeProgress,
  PROBE_INTERVAL_MS,
  type WakeStorage,
} from './wake.ts'

/** A storage that remembers nothing it was not given. */
const fakeStorage = (initial: string | null = null): WakeStorage & { read: () => string | null } => {
  const values = new Map<string, string>()
  if (initial !== null) {
    values.set(WAKE_HISTORY_KEY, initial)
  }

  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value)
    },
    read: () => values.get(WAKE_HISTORY_KEY) ?? null,
  }
}

describe('readWakeHistory', () => {
  it('is empty without a storage', () => {
    expect(readWakeHistory(null)).toEqual([])
  })

  it('is empty when the key was never written', () => {
    expect(readWakeHistory(fakeStorage())).toEqual([])
  })

  it('reads the durations it wrote', () => {
    expect(readWakeHistory(fakeStorage(JSON.stringify([12_000, 25_000])))).toEqual([12_000, 25_000])
  })

  it('keeps only the last five wakes', () => {
    const storage = fakeStorage(JSON.stringify([1, 2, 3, 4, 5, 6, 7]))
    expect(readWakeHistory(storage)).toEqual([3, 4, 5, 6, 7])
  })

  it('drops a duration that is not a measurement', () => {
    expect(readWakeHistory(fakeStorage(JSON.stringify([12_000, null, -5, 8_000, 'fast'])))).toEqual([
      12_000, 8_000,
    ])
  })

  it('is empty when the payload is not the history', () => {
    expect(readWakeHistory(fakeStorage('{"durations":[]}'))).toEqual([])
    expect(readWakeHistory(fakeStorage('not json'))).toEqual([])
  })
})

describe('recordWakeDuration', () => {
  it('remembers the wake and reads it back', () => {
    const storage = fakeStorage()

    recordWakeDuration(storage, 20_000)

    expect(readWakeHistory(storage)).toEqual([20_000])
    expect(storage.read()).toBe(JSON.stringify([20_000]))
  })

  it('keeps the last five wakes, oldest first', () => {
    const storage = fakeStorage()

    for (const duration of [10, 20, 30, 40, 50, 60]) {
      recordWakeDuration(storage, duration)
    }

    expect(readWakeHistory(storage)).toEqual([20, 30, 40, 50, 60])
  })

  it('does not store a duration that is not a measurement', () => {
    const storage = fakeStorage(JSON.stringify([15_000]))

    expect(recordWakeDuration(storage, 0)).toEqual([15_000])
    expect(recordWakeDuration(storage, -10)).toEqual([15_000])
    expect(recordWakeDuration(storage, Number.NaN)).toEqual([15_000])
    expect(readWakeHistory(storage)).toEqual([15_000])
  })

  it('changes nothing without a storage', () => {
    expect(recordWakeDuration(null, 20_000)).toEqual([])
  })

  it('survives a storage that refuses the write', () => {
    const storage: WakeStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    }

    expect(() => recordWakeDuration(storage, 20_000)).not.toThrow()
  })
})

describe('estimateWake', () => {
  it('declares the fallback without history', () => {
    expect(estimateWake([])).toEqual({ etaMs: WAKE_ETA_FALLBACK_MS, learned: false })
  })

  it('averages the history it was given', () => {
    expect(estimateWake([20_000, 40_000])).toEqual({ etaMs: 30_000, learned: true })
  })

  it('never estimates below the floor', () => {
    expect(estimateWake([1_000, 2_000])).toEqual({ etaMs: WAKE_ETA_MIN_MS, learned: true })
  })

  it('never estimates above the ceiling', () => {
    expect(estimateWake([500_000, 900_000])).toEqual({ etaMs: WAKE_ETA_MAX_MS, learned: true })
  })
})

describe('clampEta', () => {
  it('keeps the corridor', () => {
    expect(clampEta(WAKE_ETA_MIN_MS - 1)).toBe(WAKE_ETA_MIN_MS)
    expect(clampEta(45_000)).toBe(45_000)
    expect(clampEta(WAKE_ETA_MAX_MS + 1)).toBe(WAKE_ETA_MAX_MS)
  })
})

describe('wakeProgress', () => {
  it('starts at the beginning', () => {
    expect(wakeProgress(0, 60_000)).toBe(0)
  })

  it('follows the estimate at half of the way', () => {
    expect(wakeProgress(30_000, 60_000)).toBe(0.5)
  })

  it('stops at the end of the bar when the wake outgrows the estimate', () => {
    expect(wakeProgress(90_000, 60_000)).toBe(1)
  })

  it('is recalibrated by the estimate it is given', () => {
    // Half of a learned 30 s wake is the same half as of a 60 s one.
    expect(wakeProgress(15_000, 30_000)).toBe(0.5)
  })

  it('does not move without an estimate to move in', () => {
    expect(wakeProgress(10_000, 0)).toBe(0)
    expect(wakeProgress(10_000, Number.NaN)).toBe(0)
  })
})

describe('classifyWake', () => {
  it('is awake when the last probe was answered', () => {
    expect(classifyWake(0)).toBe('awake')
  })

  it('is waking while the probes go unanswered below the limit', () => {
    expect(classifyWake(1)).toBe('waking')
    expect(classifyWake(DOWN_AFTER_FAILURES - 1)).toBe('waking')
  })

  it('is down when the silence passes the limit', () => {
    expect(classifyWake(DOWN_AFTER_FAILURES)).toBe('down')
  })

  it('honours a limit the caller names', () => {
    expect(classifyWake(3, 3)).toBe('down')
  })
})

describe('the schedule of the probe', () => {
  it('asks again every two seconds', () => {
    expect(PROBE_INTERVAL_MS).toBe(2000)
  })

  it('remembers at most five wakes', () => {
    expect(WAKE_HISTORY_SIZE).toBe(5)
  })
})

describe('secondsOf', () => {
  it('says the wait in the unit the screen speaks', () => {
    expect(secondsOf(60_000)).toBe(60)
    expect(secondsOf(15_400)).toBe(15)
  })
})

describe('browserStorage', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('hands the storage of the browser when there is one', () => {
    expect(browserStorage()).toBe(globalThis.localStorage)
  })

  it('has no storage on the server, and no history either', () => {
    vi.stubGlobal('localStorage', undefined)

    expect(browserStorage()).toBeNull()
  })
})