'use client'

import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import {
  browserStorage,
  estimateWake,
  readWakeHistory,
  secondsOf,
  wakeProgress,
} from '../../../shared/api/wake.ts'
import { useWakeProbe } from '../../../shared/api/use-wake-probe.ts'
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

export function WakeBanner() {
  const { t } = useTranslation()
  const storage = useMemo(() => browserStorage(), [])

  const { state, elapsedMs, retry } = useWakeProbe()

  // The estimate is read once per mount: a wake is one wait, with one
  // rhythm. The history is only written when the wake ends.
  const estimate = useMemo(() => estimateWake(readWakeHistory(storage)), [storage])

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