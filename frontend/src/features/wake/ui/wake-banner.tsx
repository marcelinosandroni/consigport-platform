'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { probeWake } from '../../../shared/api/health.ts'
import {
  PROBE_INTERVAL_MS,
  browserStorage,
  classifyWake,
  estimateWake,
  readWakeHistory,
  recordWakeDuration,
  secondsOf,
  wakeProgress,
  type WakeState,
} from '../../../shared/api/wake.ts'
import { useLocale } from '../../../shared/i18n/provider.tsx'
import { Button } from '../../../shared/ui/button.tsx'
import { Progress } from '../../../shared/ui/progress.tsx'

/**
 * The banner of the wake.
 *
 * The free plan of Render puts the services to sleep. The banner says so
 * once — a `role="status"` region with a polite live voice — estimates how
 * long the wake will take, learned from the last wakes, and moves a
 * progress bar in that rhythm, recalibrated by the time that actually
 * passed. When the services answer, the banner disappears; when they stay
 * silent past the limit, the banner says so and offers a retry instead of
 * pretending.
 */

/** The first probe is still in flight: nothing to say yet. */
type BannerState = 'probing' | WakeState

/** How often the progress bar is redrawn while the wake runs. */
const PROGRESS_TICK_MS = 1000

export function WakeBanner() {
  const { t } = useTranslation()
  const { locale } = useLocale()
  const storage = useMemo(() => browserStorage(), [])

  const [state, setState] = useState<BannerState>('probing')
  /** The number of probing runs: a retry starts a new one. */
  const [runId, setRunId] = useState(0)
  const failures = useRef(0)
  const startedAt = useRef(0)
  const [elapsedMs, setElapsedMs] = useState(0)

  // The estimate is read once per mount: a wake is one wait, with one
  // rhythm. The history is only written when the wake ends.
  const estimate = useMemo(() => estimateWake(readWakeHistory(storage)), [storage])

  // The heartbeat of the bar: visible, and silent. The live region above
  // speaks the state; the bar just moves.
  useEffect(() => {
    if (state !== 'waking') {
      return
    }

    const tick = setInterval(() => setElapsedMs(Date.now() - startedAt.current), PROGRESS_TICK_MS)
    return () => clearInterval(tick)
  }, [state])

  // The probe loop. It asks once when the banner mounts, and again every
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
        // stops and the banner offers the retry.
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

  if (state === 'probing' || state === 'awake') {
    return null
  }

  const estimateKey = estimate.learned ? 'wake.wakingEta' : 'wake.wakingEtaFallback'
  const estimateSeconds = secondsOf(estimate.etaMs)

  return (
    <div className='border-b border-border-subtle bg-surface-raised'>
      <div className='mx-auto flex w-full max-w-[1320px] flex-col gap-space-sm px-gutter py-space-sm md:px-gutter-desktop'>
        <div role='status' aria-live='polite' className='flex flex-col items-start gap-space-xs'>
          {state === 'waking' ? (
            <>
              <p className='text-body-md text-text-primary'>{t('wake.waking')}</p>
              <p className='text-body-sm text-text-secondary'>
                {t(estimateKey, { seconds: estimateSeconds })}
              </p>
            </>
          ) : (
            <>
              <p className='text-body-md text-error'>{t('wake.down')}</p>
              <p className='max-w-[64ch] text-body-sm text-text-secondary'>{t('wake.downBody')}</p>
              <Button variant='secondary' onClick={retry} className='w-fit'>
                {t('wake.retry')}
              </Button>
            </>
          )}
        </div>

        {state === 'waking' ? (
          <Progress
            value={wakeProgress(elapsedMs, estimate.etaMs)}
            aria-label={t('wake.progress')}
            className='max-w-[64ch]'
          />
        ) : null}
      </div>
    </div>
  )
}