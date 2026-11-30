'use client'

import { useTranslation } from 'react-i18next'

import type { PortabilityState } from '../actions.ts'
import { formatMoney } from '../../../shared/format/money.ts'
import { statusTone } from '../../../shared/format/status.ts'
import { useLocale } from '../../../shared/i18n/provider.tsx'
import { Button, buttonClasses } from '../../../shared/ui/button.tsx'
import { Card } from '../../../shared/ui/card.tsx'
import { StatusBadge } from '../../../shared/ui/status-badge.tsx'

/**
 * The outcome of the submission.
 *
 * The failure speaks with two voices: the catalog of the interface, keyed by
 * the stable code of the contract, and the message of the server — the reason
 * the API actually gave ("a parcela PAR-003 não está aberta"). The second
 * voice only appears when it says something the first does not.
 *
 * Three codes of the contract deserve more than a sentence, because each one
 * leaves the reader with a question the sentence does not answer:
 *
 * - `IDEMPOTENCY_CONFLICT` — the attempt already exists, so the screen opens
 *   the panel where the existing operation is followed.
 * - `INSTALLMENT_NOT_ELIGIBLE` — the refusal is about the selection, so the
 *   screen points at the installments and offers the way back to choose
 *   again.
 * - `CENTRAL_UNAVAILABLE` — the Central is asleep, so the screen offers the
 *   retry, says the wake out loud, and tells the queue story: the submission
 *   waits and is replayed exactly once.
 */

export type SubmitOperationProps = {
  state: PortabilityState
  /** The selected installments, so the refusal points at the field. */
  installmentIds?: readonly string[]
  /** Where the reader goes back to choose the installments again. */
  agendaHref?: string
  /** The submission is running again: the retry shows the pending state. */
  pending?: boolean
  /**
   * The notice of the replay queue (task 5.5, another owner): it speaks while
   * a submission the API could not answer waits for the wake. This screen
   * only consumes the notice — the queue, the detector and the replay belong
   * to that task.
   */
  queue?: QueueNotice | null
}

/** What the queue of the wake says while it holds the submission. */
export type QueueNotice = 'queued' | 'replaying'

export function SubmitOperation({
  state,
  installmentIds = [],
  agendaHref,
  pending = false,
  queue = null,
}: SubmitOperationProps) {
  const { t } = useTranslation()
  const { locale } = useLocale()

  // The queue speaks first: while it holds the submission, the answer of the
  // attempt is no news — the replay will bring the real one.
  if (queue !== null) {
    const replaying = queue === 'replaying'
    return (
      <Card role='status' className='flex flex-col gap-space-sm p-space-md'>
        <StatusBadge tone='progress'>
          {replaying ? t('portability.queueReplaying') : t('portability.queueBadge')}
        </StatusBadge>
        <p className='text-body-md text-text-secondary'>
          {replaying ? t('portability.queueReplaying') : t('portability.queueQueued')}
        </p>
      </Card>
    )
  }

  if (state.status === 'idle') {
    return null
  }

  if (state.status === 'success') {
    return (
      // The status speaks the outcome of the submission: the protocol and the
      // total arrive without the reader hunting for them.
      <Card role='status' className='flex flex-col gap-space-sm p-space-md'>
        <StatusBadge tone='success'>{t('portability.created')}</StatusBadge>
        <p className='text-body-md text-text-secondary'>
          {t('portability.protocol')}:{' '}
          <span className='font-mono text-text-primary'>{state.protocol ?? state.operationId}</span>
        </p>
        <p className='text-body-md text-text-secondary'>
          {t('portability.total')}:{' '}
          <span className='font-mono text-text-primary'>
            {formatMoney(state.totalAmount ?? 0, locale)}
          </span>
        </p>
        {/* The panel of the operation follows the status of the operation. */}
        {state.operationId !== undefined ? (
          <a
            href={`/operacoes?operationId=${encodeURIComponent(state.operationId)}`}
            className={buttonClasses({ variant: 'primary' })}
          >
            {t('portability.track')}
          </a>
        ) : null}
      </Card>
    )
  }

  const headline =
    state.code !== undefined
      ? t(`errors.${state.code}`, { defaultValue: state.message ?? '' })
      : (state.message ?? '')
  const detail = state.message !== undefined && state.message !== headline ? state.message : undefined

  return (
    <Card className='flex flex-col gap-space-md p-space-md'>
      <StatusBadge tone={statusTone('REJECTED')}>{t('portability.failed')}</StatusBadge>
      <p role='alert' className='text-body-md text-error'>
        {headline}
      </p>
      {detail ? <p className='text-body-sm text-text-secondary'>{detail}</p> : null}

      {state.code === 'IDEMPOTENCY_CONFLICT' ? (
        // The attempt already exists: the reader wants the operation, not the
        // explanation of the conflict — the panel has it.
        <ConflictNotice t={t} />
      ) : null}

      {state.code === 'INSTALLMENT_NOT_ELIGIBLE' ? (
        <SelectionNotice state={state} installmentIds={installmentIds} agendaHref={agendaHref} t={t} />
      ) : null}

      {state.code === 'CENTRAL_UNAVAILABLE' ? <UnavailableNotice pending={pending} t={t} /> : null}
    </Card>
  )
}

/** The conflict: the existing operation, one click away. */
function ConflictNotice({ t }: { t: SubmitOperationTranslator }) {
  return (
    <div className='flex flex-col items-start gap-space-sm'>
      <p className='text-body-md text-text-secondary'>{t('portability.conflictHint')}</p>
      <a href='/operacoes' className={buttonClasses({ variant: 'secondary' })}>
        {t('portability.conflictLink')}
      </a>
    </div>
  )
}

/**
 * The refusal about the selection: the field, named.
 *
 * The server said which installment is not eligible — the message and the
 * details carry its id — and the screen repeats the selection with that one
 * marked, so the reader sees the very field the refusal is about instead of
 * hunting for it in a paragraph.
 */
function SelectionNotice({
  state,
  installmentIds,
  agendaHref,
  t,
}: {
  state: PortabilityState
  installmentIds: readonly string[]
  agendaHref: string | undefined
  t: SubmitOperationTranslator
}) {
  const texts = [state.message ?? '', ...(state.fieldErrors ?? []).map((error) => error.message)]
  const flagged = installmentIds.filter((installmentId) =>
    texts.some((text) => text.includes(installmentId)),
  )

  return (
    <div className='flex flex-col gap-space-sm'>
      <p className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
        {t('portability.selection')}
      </p>
      <ul className='flex flex-wrap gap-space-sm'>
        {installmentIds.map((installmentId) => {
          const ineligible = flagged.includes(installmentId)
          return (
            <li
              key={installmentId}
              className={[
                'inline-flex items-center gap-space-xs rounded border px-space-sm py-space-xs',
                'font-mono text-label-mono uppercase tracking-[0.06em]',
                ineligible ? 'border-error/40 bg-error/8 text-error' : 'border-border-subtle bg-surface-raised text-text-secondary',
              ].join(' ')}
            >
              {installmentId}
              {ineligible ? <span>{t('portability.ineligible')}</span> : null}
            </li>
          )
        })}
      </ul>
      {agendaHref !== undefined ? (
        <a href={agendaHref} className={buttonClasses({ variant: 'secondary' })}>
          {t('portability.chooseOther')}
        </a>
      ) : null}
    </div>
  )
}

/**
 * The Central is asleep: the retry, and the story of the queue.
 *
 * The retry is a submit of the very form: the same content carries the same
 * idempotency key, so the retry is the same attempt and never a second
 * operation. The copy says the wake out loud, because the reader deserves to
 * know the Central is waking and not broken.
 */
function UnavailableNotice({ pending, t }: { pending: boolean; t: SubmitOperationTranslator }) {
  return (
    <div className='flex flex-col items-start gap-space-sm'>
      <p className='text-body-md text-text-secondary'>{t('portability.unavailableHint')}</p>
      <p className='text-body-sm text-text-secondary'>{t('portability.unavailableQueue')}</p>
      <Button type='submit' loading={pending}>
        {t('common.retry')}
      </Button>
    </div>
  )
}

/** The translator the notices read their keys with. */
type SubmitOperationTranslator = ReturnType<typeof useTranslation>['t']