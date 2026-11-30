'use client'

import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { createApiClient, readApi, resolveApiBaseUrl } from '../../../shared/api/client.ts'
import type { components } from '../../../shared/api/schema.ts'
import { useHydratingRead } from '../../../shared/api/use-hydrating-read.ts'
import type { SupportedLocale } from '../../../shared/i18n/locales.ts'
import { Card } from '../../../shared/ui/card.tsx'
import { Skeleton, SkeletonLine, SkeletonTitle } from '../../../shared/ui/skeleton.tsx'
import { StatusBadge } from '../../../shared/ui/status-badge.tsx'
import { InstallmentTable } from './installment-table.tsx'

/**
 * The agenda the browser keeps asking for.
 *
 * The server render could not read the agenda — the API went silent while
 * it was still waking up — and drew the shell instead of a blank screen.
 * This island asks again every two seconds until the services answer:
 * with data the agenda appears, with a mapped error the screen says what
 * the API said, and while the silence holds the skeleton keeps the shape.
 */

type AgendaResponse = components['schemas']['AgendaResponse']

export type HydratingAgendaProps = {
  readonly beneficiaryId: string
  readonly locale: SupportedLocale
}

export function HydratingAgenda({ beneficiaryId, locale }: HydratingAgendaProps) {
  const { t } = useTranslation()

  const read = useCallback(
    () => {
      const client = createApiClient(resolveApiBaseUrl(), locale)
      return readApi<AgendaResponse>((signal) =>
        client.GET('/api/v1/beneficiaries/{beneficiaryId}/agenda', {
          params: { path: { beneficiaryId } },
          signal,
        }),
      )
    },
    [beneficiaryId, locale],
  )

  const { data, failure, isHydrating } = useHydratingRead(read, beneficiaryId)

  if (data !== undefined) {
    return <InstallmentTable installments={data.installments} beneficiaryId={data.beneficiaryId} />
  }

  if (failure !== undefined) {
    // The API is awake and refused: the screen names the code and offers
    // the way back to the consent, exactly as the server render would.
    return (
      <Card className='flex flex-col items-start gap-space-md p-space-lg'>
        <StatusBadge tone={failure.code === 'AUTHORIZATION_REQUIRED' ? 'technical' : 'error'}>
          {failure.code === 'AUTHORIZATION_REQUIRED' ? t('agenda.stateForbidden') : t('agenda.stateError')}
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
      {/* The wait has a voice that does not repeat itself. */}
      <p role='status' aria-live='polite' className='text-body-sm text-text-secondary'>
        {t('wake.hydrating')}
      </p>
      <SkeletonTitle />
      <div className='flex flex-col gap-space-sm'>
        <SkeletonLine />
        <SkeletonLine />
        <SkeletonLine className='w-2/3' />
      </div>
      <Skeleton className='h-16 w-full' />
    </Card>
  )
}