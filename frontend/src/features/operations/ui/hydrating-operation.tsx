'use client'

import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { createApiClient, readApi, resolveApiBaseUrl } from '../../../shared/api/client.ts'
import { useHydratingRead } from '../../../shared/api/use-hydrating-read.ts'
import type { SupportedLocale } from '../../../shared/i18n/locales.ts'
import { Card } from '../../../shared/ui/card.tsx'
import { Skeleton, SkeletonLine, SkeletonTitle } from '../../../shared/ui/skeleton.tsx'
import { StatusBadge } from '../../../shared/ui/status-badge.tsx'
import { OperationStatus } from './operation-status.tsx'
import type { OperationDetail } from './use-operation-polling.ts'

/**
 * The panel the browser keeps asking for.
 *
 * The server render could not read the operation while the API was still
 * waking up; the shell was drawn instead. The island asks again every
 * two seconds and hands the first answer to the panel, which takes over
 * the schedule from there — the reader never waits on a blank screen.
 */

export type HydratingOperationProps = {
  readonly operationId: string
  readonly locale: SupportedLocale
}

export function HydratingOperation({ operationId, locale }: HydratingOperationProps) {
  const { t } = useTranslation()

  const read = useCallback(
    () => {
      const client = createApiClient(resolveApiBaseUrl(), locale)
      return readApi<OperationDetail>((signal) =>
        client.GET('/api/v1/portability-operations/{operationId}', {
          params: { path: { operationId } },
          signal,
        }),
      )
    },
    [operationId, locale],
  )

  const { data, failure, isHydrating } = useHydratingRead(read, operationId)

  if (data !== undefined) {
    return <OperationStatus operationId={operationId} initialOperation={data} />
  }

  if (failure !== undefined) {
    return (
      <Card className='flex flex-col items-start gap-space-md p-space-lg'>
        <StatusBadge tone={failure.code === 'OPERATION_NOT_FOUND' ? 'neutral' : 'error'}>
          {failure.code === 'OPERATION_NOT_FOUND'
            ? t('operations.stateUnknown')
            : t('operations.stateError')}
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
      <div className='grid gap-space-md md:grid-cols-2'>
        <div className='flex flex-col gap-space-sm'>
          <SkeletonLine />
          <Skeleton className='h-8 w-1/2' />
        </div>
        <div className='flex flex-col gap-space-sm'>
          <SkeletonLine />
          <Skeleton className='h-8 w-1/2' />
        </div>
      </div>
    </Card>
  )
}