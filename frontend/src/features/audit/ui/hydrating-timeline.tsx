'use client'

import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { createApiClient, readApi, resolveApiBaseUrl } from '../../../shared/api/client.ts'
import type { components } from '../../../shared/api/schema.ts'
import { useHydratingRead } from '../../../shared/api/use-hydrating-read.ts'
import { createTranslator } from '../../../shared/i18n/server.ts'
import type { SupportedLocale } from '../../../shared/i18n/locales.ts'
import { Card } from '../../../shared/ui/card.tsx'
import { Skeleton, SkeletonLine, SkeletonTitle } from '../../../shared/ui/skeleton.tsx'
import { StatusBadge } from '../../../shared/ui/status-badge.tsx'
import { EventTimeline } from './event-timeline.tsx'

/**
 * The trail the browser keeps asking for.
 *
 * The server render could not read the events while the API was still
 * waking up; the shell was drawn instead. The island asks again every
 * two seconds: the trail appears when the services answer, the screen
 * names the refusal when they answer with a code, and the skeleton
 * holds the shape while the silence holds.
 */

type OperationEventsResponse = components['schemas']['OperationEventsResponse']

export type HydratingTimelineProps = {
  readonly operationId: string
  readonly locale: SupportedLocale
}

export function HydratingTimeline({ operationId, locale }: HydratingTimelineProps) {
  const { t } = useTranslation()

  const read = useCallback(
    () => {
      const client = createApiClient(resolveApiBaseUrl(), locale)
      return readApi<OperationEventsResponse>((signal) =>
        client.GET('/api/v1/portability-operations/{operationId}/events', {
          params: { path: { operationId } },
          signal,
        }),
      )
    },
    [operationId, locale],
  )

  const { data, failure, isHydrating } = useHydratingRead(read, operationId)

  if (data !== undefined) {
    if (data.events.length === 0) {
      return (
        <Card className='flex flex-col items-start gap-space-md p-space-lg'>
          <StatusBadge tone='neutral'>{t('audit.stateEmpty')}</StatusBadge>
          <p className='max-w-[64ch] text-body-md text-text-secondary'>{t('audit.empty')}</p>
        </Card>
      )
    }

    return <EventTimeline events={data.events} locale={locale} t={createTranslator(locale)} />
  }

  if (failure !== undefined) {
    return (
      <Card className='flex flex-col items-start gap-space-md p-space-lg'>
        <StatusBadge tone={failure.code === 'OPERATION_NOT_FOUND' ? 'neutral' : 'error'}>
          {failure.code === 'OPERATION_NOT_FOUND' ? t('audit.stateUnknown') : t('audit.stateError')}
        </StatusBadge>
        <p className='max-w-[64ch] text-body-md text-text-secondary'>
          {t(`errors.${failure.code}`, failure.message)}
        </p>
      </Card>
    )
  }

  if (!isHydrating) {
    return null
  }

  return (
    <Card className='flex flex-col gap-space-md p-space-lg'>
      <p role='status' aria-live='polite' className='text-body-sm text-text-secondary'>
        {t('wake.hydrating')}
      </p>
      <SkeletonTitle />
      <div className='flex flex-col gap-space-md'>
        <SkeletonLine />
        <SkeletonLine />
        <Skeleton className='h-12 w-full' />
        <SkeletonLine />
      </div>
    </Card>
  )
}