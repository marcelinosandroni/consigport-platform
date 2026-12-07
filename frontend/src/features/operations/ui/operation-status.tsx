'use client'

import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  isTerminalStatus,
  POLL_INTERVAL_MS,
  useOperationPolling,
  type OperationDetail,
} from './use-operation-polling.ts'
import { formatDateTime } from '../../../shared/format/date.ts'
import { formatMoney } from '../../../shared/format/money.ts'
import { statusLabelKey, statusTone } from '../../../shared/format/status.ts'
import { useLocale } from '../../../shared/i18n/provider.tsx'
import { Button, buttonClasses } from '../../../shared/ui/button.tsx'
import { Card } from '../../../shared/ui/card.tsx'
import { Skeleton } from '../../../shared/ui/skeleton.tsx'
import { StatusBadge } from '../../../shared/ui/status-badge.tsx'

/**
 * The panel of the operation.
 *
 * The island is the leaf: it owns the polling and nothing else. The page
 * around it is a Server Component, and the state it delivers is the first
 * answer the reader sees — the island takes over from there and asks again
 * every two seconds until the operation ends.
 *
 * The panel answers one question while the operation lives: what is
 * happening right now, and when the next check comes. A skeleton stands for
 * the load, the terminal state carries the result and the next step, and the
 * countdown respects the instant the server declares. The heartbeat is
 * visible for the eye and silent for the ear: only the state of the
 * operation is announced.
 */

export type OperationStatusProps = {
  readonly operationId: string
  readonly initialOperation?: OperationDetail
}

/** A fact of the operation: the label above, the value below. */
function Detail({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div className='flex flex-col gap-space-xs'>
      <dt className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
        {label}
      </dt>
      <dd className='text-body-md text-text-primary'>{value}</dd>
    </div>
  )
}

/** The check of a concluded step: decoration, the label carries the meaning. */
function CheckIcon({ className }: { readonly className?: string }) {
  return (
    <svg
      aria-hidden='true'
      focusable='false'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='2.5'
      strokeLinecap='round'
      strokeLinejoin='round'
      className={className}
    >
      <path d='M20 6 9 17l-5-5' />
    </svg>
  )
}

/** The mark of the automated cycle: an aside, not an alarm. */
function InfoIcon({ className }: { readonly className?: string }) {
  return (
    <svg
      aria-hidden='true'
      focusable='false'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='2'
      strokeLinecap='round'
      strokeLinejoin='round'
      className={className}
    >
      <circle cx='12' cy='12' r='9' />
      <path d='M12 8h.01' />
      <path d='M12 11v5' />
    </svg>
  )
}

/**
 * The instant the reader sees, refreshed once a second.
 *
 * The countdown is visible information, not an alarm: the interval only runs
 * while the operation is being followed, and the component re-renders once
 * per second — nothing else on the screen depends on it.
 */
function useNow(polling: boolean): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!polling) {
      return
    }

    // The clock aligns with the render that started the polling — the answer
    // may have taken a while to arrive — and ticks once per second after.
    const immediate = setTimeout(() => setNow(Date.now()), 0)
    const interval = setInterval(() => setNow(Date.now()), 1000)

    return () => {
      clearTimeout(immediate)
      clearInterval(interval)
    }
  }, [polling])

  return now
}

/** What is happening right now, by the state of the operation. */
const NOW_TEXT_KEYS: Record<string, string> = {
  CREATED: 'operations.nowCreated',
  PENDING: 'operations.nowPending',
  CONFIRMED: 'operations.nowConfirmed',
  INTEGRATION_ERROR: 'operations.nowIntegrationError',
}

/**
 * The four steps of the portability, read from the operation itself.
 *
 * Each step is concluded when the operation carries what the step produced:
 * the installments were chosen, the receiving account was given, the
 * operation reached its terminal state. Nothing here is a claim the data
 * cannot back — the first not-concluded step is the current one.
 */
function StepStrip({ operation }: { readonly operation: OperationDetail }) {
  const { t } = useTranslation()

  const marks = [
    { labelKey: 'operations.stepAuthorize', done: true },
    { labelKey: 'operations.stepChoose', done: operation.installments.length > 0 },
    { labelKey: 'operations.stepAccount', done: operation.receivingAccount !== null },
    { labelKey: 'operations.stepFollow', done: isTerminalStatus(operation.status) },
  ]
  const currentIndex = marks.findIndex((mark) => !mark.done)

  return (
    <ol
      aria-label={t('operations.stepsTitle')}
      className='grid gap-space-sm md:grid-cols-2 lg:grid-cols-4'
    >
      {marks.map((mark, index) => {
        const current = index === currentIndex

        return (
          <li
            key={mark.labelKey}
            className={[
              'flex items-center gap-space-sm rounded border p-space-sm',
              current
                ? 'border-primary/40 bg-primary/8'
                : 'border-border-subtle bg-surface-raised',
            ].join(' ')}
          >
            <span className='font-mono text-label-mono text-text-muted'>
              {String(index + 1).padStart(2, '0')}
            </span>
            <span className='text-body-sm text-text-primary'>{t(mark.labelKey)}</span>
            <span className='ml-auto flex items-center'>
              {mark.done ? <CheckIcon className='size-4 text-secondary' /> : null}
              {current ? (
                <StatusBadge tone='progress' withDot={false}>
                  {t('operations.stepCurrent')}
                </StatusBadge>
              ) : null}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

/** The load: bars where the facts will be, and the state said once. */
function OperationSkeleton({ unavailable, onRetry }: { readonly unavailable: boolean; readonly onRetry: () => void }) {
  const { t } = useTranslation()

  if (unavailable) {
    return (
      <Card className='flex flex-col items-start gap-space-md p-space-lg'>
        <p className='text-body-md text-text-secondary'>{t('operations.unavailable')}</p>
        <Button variant='secondary' onClick={onRetry}>
          {t('common.retry')}
        </Button>
      </Card>
    )
  }

  return (
    <Card aria-busy='true' className='flex flex-col gap-space-md p-space-lg'>
      {/* The state of the load is announced once; the bars are decoration. */}
      <p role='status' className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
        {t('operations.loading')}
      </p>
      <div className='flex flex-col gap-space-sm'>
        <Skeleton className='h-8 w-48' />
        <Skeleton className='h-4 w-full' />
        <Skeleton className='h-4 w-2/3' />
        <Skeleton className='h-4 w-1/2' />
      </div>
    </Card>
  )
}

export function OperationStatus({ operationId, initialOperation }: OperationStatusProps) {
  const { t } = useTranslation()
  const { locale } = useLocale()
  const { operation, failure, isFetching, nextCheckAt, refresh } = useOperationPolling({
    operationId,
    locale,
    initialOperation,
  })

  const terminal = operation !== undefined && isTerminalStatus(operation.status)
  const polling = operation !== undefined && failure === undefined && !terminal
  const now = useNow(polling)

  if (operation === undefined) {
    return (
      <OperationSkeleton unavailable={failure !== undefined} onRetry={refresh} />
    )
  }

  const secondsLeft =
    nextCheckAt === undefined ? undefined : Math.max(0, Math.ceil((nextCheckAt - now) / 1000))
  const nextCheckText =
    secondsLeft === undefined
      ? undefined
      : secondsLeft <= 0
        ? t('operations.nextCheckNow')
        : t('operations.nextCheckIn', { seconds: secondsLeft })
  const nowTextKey = NOW_TEXT_KEYS[operation.status] ?? 'operations.polling'
  const nowLine = [t(nowTextKey), nextCheckText].filter((part) => part !== undefined && part.length > 0).join('; ')

  const labelKey = statusLabelKey(operation.status)

  return (
    <div className='flex flex-col gap-space-md'>
      <StepStrip operation={operation} />

      <Card className='flex flex-col gap-space-md p-space-lg'>
        {/* The live region speaks the state of the operation and nothing else:
            the badge changes when the operation moves, and the protocol arrives
            once. The countdown below is visible but silent — a region that
            speaks every two seconds is noise, not information. */}
        <div
          aria-live='polite'
          className='flex flex-wrap items-center justify-between gap-space-sm'
        >
          <div className='flex flex-wrap items-center gap-space-sm'>
            <StatusBadge tone={statusTone(operation.status)}>
              {labelKey === undefined ? operation.status : t(labelKey)}
            </StatusBadge>
            <span className='font-mono text-body-sm text-text-secondary'>
              {operation.protocol ?? operation.operationId}
            </span>
          </div>
          {polling ? (
            <span className='flex items-center gap-space-xs font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
              <span aria-hidden='true' className='size-2 rounded-full bg-secondary' />
              {t('operations.realtime')}
            </span>
          ) : null}
        </div>

        <dl className='grid gap-space-md md:grid-cols-2'>
          <Detail label={t('operations.totalAmount')} value={formatMoney(operation.totalAmount, locale)} />
          <Detail
            label={t('operations.installments')}
            value={t('operations.installmentCount', { count: operation.installments.length })}
          />
          <Detail label={t('operations.creditor')} value={operation.assigneeCreditor} />
          <Detail
            label={t('operations.updatedAt')}
            value={formatDateTime(operation.updatedAt, locale)}
          />
        </dl>

        {operation.status === 'REJECTED' && operation.rejectionReason !== null ? (
          <div className='flex flex-col gap-space-xs'>
            <p className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
              {t('operations.rejectionReason')}
            </p>
            <p className='font-mono text-body-md text-error'>{operation.rejectionReason}</p>
          </div>
        ) : null}

        {/* The heartbeat of the polling: what happens now, and when the next
            check comes. Visible for the eye, silent for the ear. */}
        <p className='text-body-sm text-text-secondary'>
          {terminal ? t('operations.terminal') : nowLine}
        </p>

        {terminal ? (
          <div className='flex flex-col gap-space-md rounded border border-border-subtle bg-surface-container-low p-space-md'>
            <div className='flex flex-col gap-space-xs'>
              <p className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
                {t('operations.result')}
              </p>
              <p className='text-body-md text-text-primary'>
                {operation.status === 'COMPLETED'
                  ? t('operations.completedResult')
                  : t('operations.rejectedResult')}
              </p>
              {operation.accountUpdatedAt !== null ? (
                <p className='text-body-sm text-text-secondary'>
                  {t('operations.accountUpdatedAt')}:{' '}
                  {formatDateTime(operation.accountUpdatedAt, locale)}
                </p>
              ) : null}
            </div>
            <div className='flex flex-col gap-space-xs'>
              <p className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
                {t('operations.nextStep')}
              </p>
              <p className='text-body-md text-text-secondary'>
                {operation.status === 'COMPLETED'
                  ? t('operations.completedNextStep')
                  : t('operations.rejectedNextStep')}
              </p>
              {operation.status === 'REJECTED' ? (
                <a
                  href='/portabilidade'
                  className={`${buttonClasses({ variant: 'secondary' })} w-fit`}
                >
                  {t('operations.create')}
                </a>
              ) : null}
            </div>
          </div>
        ) : null}

        {failure !== undefined ? (
          <p role='alert' className='text-body-sm text-error'>
            {t(`errors.${failure.code}`, failure.message)}
          </p>
        ) : null}

        {/* The note of the automated cycle: the reader stops watching the
            screen because the system is the one asking. */}
        <div className='flex items-start gap-space-sm rounded border border-border-subtle bg-surface-container-low p-space-md'>
          <InfoIcon className='mt-space-xs size-4 shrink-0 text-text-secondary' />
          <div className='flex flex-col gap-space-xs'>
            <p className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
              {t('operations.autoSyncTitle')}
            </p>
            <p className='max-w-[64ch] text-body-sm text-text-secondary'>
              {t('operations.autoSyncNote')}
            </p>
          </div>
        </div>

        <div className='flex flex-wrap items-center gap-space-md'>
          <Button variant='ghost' onClick={refresh} loading={isFetching}>
            {t('operations.refresh')}
          </Button>
          {/* The trail of the operation: what happened, in order, without edits. */}
          <a
            href={`/auditoria?operationId=${encodeURIComponent(operation.operationId)}`}
            className={buttonClasses({ variant: 'ghost' })}
          >
            {t('operations.audit')}
          </a>
          <a href='/' className={buttonClasses({ variant: 'ghost' })}>
            {t('operations.backHome')}
          </a>
        </div>
      </Card>

      <p className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-muted'>
        {t('operations.factPollingLine', { seconds: POLL_INTERVAL_MS / 1000 })}
      </p>
    </div>
  )
}