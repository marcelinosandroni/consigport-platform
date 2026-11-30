'use client'

import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { probeWake } from '../../../shared/api/health.ts'
import {
  PROBE_INTERVAL_MS,
  classifyWake,
  recordWakeDuration,
  type WakeState,
} from '../../../shared/api/wake.ts'
import { useLocale } from '../../../shared/i18n/provider.tsx'
import { Button } from '../../../shared/ui/button.tsx'

/**
 * The banner of the wake.
 *
 * The free plan of Render puts the services to sleep. The banner says so
 * once — a `role="status"` region with a polite live voice — keeps asking
 * while the services have not answered, and disappears the moment they
 * do. When the silence passes the limit the banner says so and offers a
 * retry instead of pretending: a failure is not an eternal bar.
 */

/** The first probe is still in flight: nothing to say yet. */
type BannerState = 'probing' | WakeState

export function WakeBanner() {
  const { t } = useTranslation()
  const { locale } = useLocale()

  const [state, setState] = useState<BannerState>('probing')
  /** The number of probing runs: a retry starts a new one. */
  const [runId, setRunId] = useState(0)
  const failures = useRef(0)
  const startedAt = useRef(0)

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
        recordWakeDuration(globalThis.localStorage, Date.now() - startedAt.current)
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
  }, [locale, runId])

  const retry = () => {
    failures.current = 0
    startedAt.current = Date.now()
    setRunId((current) => current + 1)
  }

  if (state === 'probing' || state === 'awake') {
    return null
  }

  return (
    <div className='border-b border-border-subtle bg-surface-raised'>
      <div className='mx-auto flex w-full max-w-[1320px] px-gutter py-space-sm md:px-gutter-desktop'>
        <div role='status' aria-live='polite' className='flex flex-col items-start gap-space-xs'>
          {state === 'waking' ? (
            <p className='text-body-md text-text-primary'>{t('wake.waking')}</p>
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
      </div>
    </div>
  )
}