'use client'

import { useActionState, useEffect, useRef, useState, useTransition } from 'react'
import { useTranslation } from 'react-i18next'

import type { ReactNode } from 'react'

import { submitPortabilityOperation, type PortabilityState } from '../actions.ts'
import { createIdempotencyKey } from '../idempotency.ts'
import { useLocale } from '../../../shared/i18n/provider.tsx'
import { queueSubmission, unqueueSubmission, useQueue } from '../../../shared/api/queue-store.ts'
import type { QueuedSubmission } from '../../../shared/api/queue.ts'
import { useWakeProbe } from '../../../shared/api/use-wake-probe.ts'
import { Card } from '../../../shared/ui/card.tsx'
import { TextField } from '../../../shared/ui/field.tsx'
import { SubmitOperation } from './submit-operation.tsx'

/**
 * The receiving account of the operation.
 *
 * The island is the leaf: it owns the fields, the pending state and the key of
 * the attempt. The mutation belongs to the server action — the browser never
 * speaks to the API — and the form works without JavaScript, because the action
 * is the `action` of the form.
 *
 * When the API is asleep the submission is not lost (task 5.5): the attempt
 * joins a persisted queue and the very form is resubmitted once per wake,
 * carrying the same idempotency key — so the backend sees a retry of the same
 * attempt, never a duplicate. A definitive refusal comes back to the form with
 * the message the server gave.
 */

export type ReceivingAccountFormProps = {
  beneficiaryId: string
  agreementId: string
  installmentIds: readonly string[]
  /**
   * The step rendered between the review and the submission feedback — the
   * savings simulator, which owns the "Continuar para portabilidade" CTA and
   * submits this very form with the proposal values attached.
   */
  children?: ReactNode
}

const INITIAL_STATE: PortabilityState = { status: 'idle' }

type Account = {
  bank: string
  branch: string
  account: string
  assigneeCreditor: string
}

const EMPTY_ACCOUNT: Account = {
  bank: '',
  branch: '',
  account: '',
  assigneeCreditor: 'ConsigPort',
}

/** The attempt: the fingerprint of the payload and the key that names it. */
type Attempt = {
  readonly fingerprint: string
  readonly key: string
}

/** The account a queued submission carries back to the form. */
const accountOf = (submission: QueuedSubmission): Account => ({
  bank: submission.receivingAccount.bank,
  branch: submission.receivingAccount.branch,
  account: submission.receivingAccount.account,
  assigneeCreditor: submission.assigneeCreditor,
})

export function ReceivingAccountForm({
  beneficiaryId,
  agreementId,
  installmentIds,
  children,
}: ReceivingAccountFormProps) {
  const { t } = useTranslation()
  const { locale } = useLocale()

  // A submission from an earlier visit comes back to the form, so the wake
  // can replay the very attempt the reader made.
  const queue = useQueue()
  const [account, setAccount] = useState<Account>(
    queue.length === 0 ? EMPTY_ACCOUNT : accountOf(queue[0] as QueuedSubmission),
  )
  const [attempt, setAttempt] = useState<Attempt | null>(null)

  // The attempt: the fingerprint of the payload and the key that names it.
  const keyInput = useRef<HTMLInputElement>(null)
  const form = useRef<HTMLFormElement>(null)

  const wake = useWakeProbe()
  const [state, formAction, pending] = useActionState(submitPortabilityOperation, INITIAL_STATE)
  // O envio sai do onSubmit, não do `action` do form: sem a transição o React
  // avisa que a ação assíncrona foi chamada fora de uma, e o `pending` do
  // useActionState deixa de refletir o envio (o botão podia ser clicado duas
  // vezes durante a espera).
  const [, startTransition] = useTransition()

  // Navigate to the operations page when the submission succeeds.
  // The server action returns a success state with the operationId, so we
  // navigate to the operations tracking page to show the success feedback.
  useEffect(() => {
    if (state.status === 'success' && state.operationId !== undefined) {
      window.location.href = `/operacoes?operationId=${encodeURIComponent(state.operationId)}`
    }
  }, [state.status, state.operationId])

  const fingerprint = JSON.stringify({
    beneficiaryId,
    agreementId,
    installmentIds,
    ...account,
  })

  /** The attempt: the fingerprint of the payload and the key that names it. */
  const handleSubmit = (e: React.FormEvent<HTMLFormElement> | React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.stopPropagation()
    const key =
      attempt !== null && attempt.fingerprint === fingerprint ? attempt.key : createIdempotencyKey()

    setAttempt({ fingerprint, key })

    if (keyInput.current !== null) {
      keyInput.current.value = key
    }

    // Submit via the server action directly (bypasses native form submit).
    const formData = new FormData(form.current!)
    startTransition(() => {
      formAction(formData)
    })
  }

  const fieldError = (field: string): string | undefined =>
    state.fieldErrors?.find((error) => error.field === field)?.message

  const update = (field: keyof Account, value: string) =>
    setAccount((current) => ({ ...current, [field]: value }))

  // A submission the API could not answer joins the queue, once per attempt.
  //
  // Two silences say the same thing: the action could not reach the API at
  // all, or the services are not answering the browser either. A refusal
  // that arrives while the services are up is the truth about the operation
  // and is shown at once — only a failure of the wake is queued.
  const servicesAsleep = state.unreachable === true || wake.state === 'waking' || wake.state === 'down'
  const inQueue = attempt !== null && queue.some((entry) => entry.key === attempt.key)

  useEffect(() => {
    if (state.status !== 'error' || state.code === 'VALIDATION_ERROR' || attempt === null) {
      return
    }
    if (!servicesAsleep || inQueue) {
      return
    }

    queueSubmission({
      key: attempt.key,
      queuedAt: new Date().toISOString(),
      beneficiaryId,
      agreementId,
      installmentIds,
      assigneeCreditor: account.assigneeCreditor,
      receivingAccount: {
        bank: account.bank,
        branch: account.branch,
        account: account.account,
      },
      locale,
    })
  }, [
    account,
    agreementId,
    attempt,
    beneficiaryId,
    inQueue,
    installmentIds,
    locale,
    queue,
    servicesAsleep,
    state,
  ])

  // The answer is definitive: the queue retires the entry and the screen shows
  // what the API said — the protocol, or the refusal with its message.
  useEffect(() => {
    if (attempt === null || state.status === 'idle' || servicesAsleep || !inQueue) {
      return
    }

    unqueueSubmission(attempt.key)
  }, [attempt, inQueue, servicesAsleep, state.status])

  // The retry belongs to the wake: the very form is resubmitted once when the
  // services answer, carrying the same idempotency key. A wake that goes
  // silent again reopens the retry; a definitive answer ends it.
  useEffect(() => {
    if (wake.state !== 'awake' || !inQueue) {
      return
    }

    form.current?.requestSubmit()
  }, [inQueue, wake.state])

  return (
    <form ref={form} onSubmit={handleSubmit} className='flex flex-col gap-space-md'>
      <input type='hidden' name='beneficiaryId' value={beneficiaryId} />
      <input type='hidden' name='agreementId' value={agreementId} />
      <input type='hidden' name='installmentIds' value={installmentIds.join(',')} />
      <input type='hidden' name='locale' value={locale} />
      {/* The key of the attempt: written by the submit handler, read by the action. */}
      <input type='hidden' name='idempotencyKey' ref={keyInput} defaultValue='' />

      <TextField
        id='bank'
        name='bank'
        label={t('portability.bank')}
        placeholder={t('portability.bankPlaceholder')}
        value={account.bank}
        onChange={(event) => update('bank', event.target.value)}
        error={fieldError('bank')}
        required
      />

      <TextField
        id='branch'
        name='branch'
        label={t('portability.branch')}
        placeholder={t('portability.branchPlaceholder')}
        value={account.branch}
        onChange={(event) => update('branch', event.target.value)}
        error={fieldError('branch')}
        required
      />

      <TextField
        id='account'
        name='account'
        label={t('portability.account')}
        placeholder={t('portability.accountPlaceholder')}
        value={account.account}
        onChange={(event) => update('account', event.target.value)}
        error={fieldError('account')}
        required
      />

      <TextField
        id='assigneeCreditor'
        name='assigneeCreditor'
        label={t('portability.assigneeCreditor')}
        value={account.assigneeCreditor}
        onChange={(event) => update('assigneeCreditor', event.target.value)}
        error={fieldError('assigneeCreditor')}
        required
      />

      {/*
        The confirmation before the submission: the summary of the selection
        lives above (the page reads the agenda and shows the chips and the
        total), and here the reader hears the three sentences that make the
        submission safe — what the Central does after it, why resending does
        not duplicate, and what is written to the payroll sheet.
      */}
      <Card className='flex flex-col gap-space-xs p-space-md'>
        <h2 className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
          {t('portability.review')}
        </h2>
        <p className='text-body-md text-text-secondary'>{t('portability.reviewCheck')}</p>
        <p className='text-body-md text-text-secondary'>{t('portability.idempotencyNote')}</p>
      </Card>

      {children}

      <p className='text-body-sm text-text-secondary'>{t('portability.reviewSafe')}</p>

      <div className='flex flex-wrap justify-end gap-space-md pt-space-sm'>
        <SubmitOperation
        state={state}
        installmentIds={installmentIds}
        agendaHref={`/agenda?beneficiaryId=${encodeURIComponent(beneficiaryId)}`}
        pending={pending}
        queue={inQueue && servicesAsleep ? (pending ? 'replaying' : 'queued') : null}
      />
      </div>
    </form>
  )
}