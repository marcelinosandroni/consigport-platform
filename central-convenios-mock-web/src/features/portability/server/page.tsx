import type { ReactNode } from 'react'

import { createApiClient, resolveApiBaseUrl } from '../../../shared/api/client.ts'
import { parseApiError, type ApiError } from '../../../shared/api/errors.ts'
import type { components } from '../../../shared/api/schema.ts'
import { formatDate } from '../../../shared/format/date.ts'
import { formatMoney, sumAmounts } from '../../../shared/format/money.ts'
import type { SupportedLocale } from '../../../shared/i18n/locales.ts'
import type { Translator } from '../../../shared/i18n/server.ts'
import { buttonClasses } from '../../../shared/ui/button.tsx'
import { Card } from '../../../shared/ui/card.tsx'
import { PageHeader } from '../../../shared/ui/page-header.tsx'
import { StatusBadge, type StatusTone } from '../../../shared/ui/status-badge.tsx'
import { ReceivingAccountForm } from '../ui/receiving-account-form.tsx'
import { SavingsSimulator } from '../ui/savings-simulator.tsx'

/**
 * The portability request.
 *
 * A Server Component: it reads the agenda during the render — with the
 * language of the cookie in the `Accept-Language` — so the reader sees what
 * is about to be ported with the real amounts of the selected installments,
 * and hands the account form to the client leaf. The page fetches nothing
 * the contract does not already publish: no rate, no rate change, no bank
 * name — only the installments the Central answered with.
 */

/** The installment as the public contract publishes it. */
type Installment = components['schemas']['Installment']

export type PortabilityPageProps = {
  beneficiaryId: string
  agreementId: string
  installmentIds: readonly string[]
  locale: SupportedLocale
  t: Translator
}

/** The address that brings the reader back to the choice of the installments. */
const agendaHref = (beneficiaryId: string): string =>
  `/agenda?beneficiaryId=${encodeURIComponent(beneficiaryId)}`

/** The address of the request itself: the retry of a failed read. */
const selfHref = ({
  beneficiaryId,
  agreementId,
  installmentIds,
}: {
  beneficiaryId: string
  agreementId: string
  installmentIds: readonly string[]
}): string =>
  `/portabilidade?beneficiaryId=${encodeURIComponent(beneficiaryId)}&agreementId=${encodeURIComponent(agreementId)}&installments=${encodeURIComponent(installmentIds.join(','))}`

function PortabilityShell({ t, children }: { t: Translator; children: ReactNode }) {
  return (
    <section className='flex flex-col gap-space-lg'>
      <PageHeader
        eyebrow={t('portability.eyebrow')}
        title={t('portability.title')}
        description={t('portability.description')}
      />
      {children}
    </section>
  )
}

/**
 * A state of the request: the forbidden one, the unknown one, the failure.
 *
 * The screen always says something. A request that could not be read is not
 * a blank page: it names the state and offers the way out.
 */
function PortabilityState({
  tone,
  label,
  message,
  action,
}: {
  tone: StatusTone
  label: string
  message: string
  action?: { href: string; label: string }
}) {
  return (
    <Card className='flex flex-col items-start gap-space-md p-space-lg'>
      <StatusBadge tone={tone}>{label}</StatusBadge>
      <p className='max-w-[64ch] text-body-md text-text-secondary'>{message}</p>
      {action !== undefined ? (
        <a href={action.href} className={buttonClasses({ variant: 'primary' })}>
          {action.label}
        </a>
      ) : null}
    </Card>
  )
}

/** The failure of the read, decided by the code of the contract. */
function PortabilityErrorState({
  failure,
  retryHref,
  t,
}: {
  failure: ApiError
  retryHref: string
  t: Translator
}) {
  const message = t(`errors.${failure.code}`, failure.message)

  if (failure.code === 'AUTHORIZATION_REQUIRED' || failure.code === 'AUTHORIZATION_NOT_FOUND') {
    return (
      <PortabilityState
        tone='technical'
        label={t('portability.stateEmpty')}
        message={message}
        action={{ href: '/autorizacao', label: t('agenda.authorize') }}
      />
    )
  }

  if (failure.code === 'BENEFICIARY_NOT_FOUND') {
    return <PortabilityState tone='neutral' label={t('portability.stateEmpty')} message={message} />
  }

  return (
    <PortabilityState
      tone='error'
      label={t('portability.failed')}
      message={message}
      action={{ href: retryHref, label: t('common.retry') }}
    />
  )
}

/**
 * The summary of the selection: chips and the total.
 *
 * Every number comes from the agenda the Central answered with — the
 * installment amount and the discount date — and the total is their exact
 * sum. An installment the agenda no longer knows keeps its chip, so the
 * reader sees the very selection the URL carries, but it adds nothing to
 * the total: an amount nobody declared is not shown.
 */
function SelectionSummary({
  installments,
  missingCount,
  total,
  beneficiaryId,
  locale,
  t,
}: {
  installments: readonly Installment[]
  missingCount: number
  total: number | undefined
  beneficiaryId: string
  locale: SupportedLocale
  t: Translator
}) {
  return (
    <Card className='flex flex-col gap-space-md p-space-md'>
      <div className='flex flex-wrap items-baseline justify-between gap-space-sm'>
        <h2 className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
          {t('portability.selection')}
        </h2>
        <a
          href={agendaHref(beneficiaryId)}
          className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary hover:text-primary'
        >
          {t('portability.changeSelection')}
        </a>
      </div>

      <ul className='flex flex-wrap gap-space-sm'>
        {installments.map((installment) => (
          <li
            key={installment.installmentId}
            className='flex flex-col gap-space-xs rounded border border-primary/40 bg-primary/8 px-space-sm py-space-xs'
          >
            <span className='font-mono text-label-mono uppercase tracking-[0.06em] text-primary'>
              {installment.installmentId} · {installment.agreementId}
            </span>
            <span className='text-body-sm text-text-secondary'>
              {formatMoney(installment.amount, locale)} · {formatDate(installment.discountDate, locale)}
            </span>
          </li>
        ))}
      </ul>

      {missingCount > 0 ? (
        <p className='text-body-sm text-text-secondary'>{t('portability.staleSelection')}</p>
      ) : null}

      {total !== undefined ? (
        <div className='flex flex-wrap items-baseline justify-between gap-space-sm'>
          <span className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
            {t('portability.total')}
          </span>
          <span className='flex items-baseline gap-space-xs'>
            <span className='text-headline-md text-text-primary'>{formatMoney(total, locale)}</span>
            <span className='text-body-sm text-text-secondary'>{t('portability.perMonth')}</span>
          </span>
        </div>
      ) : null}
    </Card>
  )
}

/** The request itself, read during the render. */
export async function PortabilityContent({
  beneficiaryId,
  agreementId,
  installmentIds,
  locale,
  t,
}: PortabilityPageProps) {
  const client = createApiClient(resolveApiBaseUrl(), locale)
  const { data, error } = await client.GET('/api/v1/beneficiaries/{beneficiaryId}/agenda', {
    params: { path: { beneficiaryId } },
  })

  if (data === undefined) {
    return (
      <PortabilityErrorState
        failure={parseApiError(error)}
        retryHref={selfHref({ beneficiaryId, agreementId, installmentIds })}
        t={t}
      />
    )
  }

  const selected = installmentIds.flatMap((installmentId) => {
    const installment = data.installments.find((candidate) => candidate.installmentId === installmentId)
    return installment === undefined ? [] : [installment]
  })

  // The selection the URL carries is gone: the agenda no longer has any of
  // the installments. The screen says so instead of sending a request the
  // Central would refuse.
  if (selected.length === 0) {
    return (
      <PortabilityState
        tone='neutral'
        label={t('portability.stateEmpty')}
        message={t('portability.staleSelection')}
        action={{ href: agendaHref(beneficiaryId), label: t('portability.choose') }}
      />
    )
  }

  const amounts = selected.map((installment) => installment.amount)

  return (
    <>
      <SelectionSummary
        installments={selected}
        missingCount={installmentIds.length - selected.length}
        total={sumAmounts(amounts)}
        beneficiaryId={beneficiaryId}
        locale={locale}
        t={t}
      />

      <ReceivingAccountForm
        beneficiaryId={beneficiaryId}
        agreementId={agreementId}
        installmentIds={installmentIds}
      >
        <SavingsSimulator
          installments={selected}
          locale={locale}
          t={t}
        />
      </ReceivingAccountForm>
    </>
  )
}

/** The request of a selection the URL named. */
export function PortabilityPage(props: PortabilityPageProps) {
  return (
    <PortabilityShell t={props.t}>
      <PortabilityContent {...props} />
    </PortabilityShell>
  )
}

/** The request without a selection: the screen points back to the agenda. */
export function PortabilityWithoutSelection({ t }: { t: Translator }) {
  return (
    <PortabilityShell t={t}>
      <PortabilityState
        tone='neutral'
        label={t('portability.stateEmpty')}
        message={t('portability.noSelection')}
        action={{ href: '/agenda', label: t('portability.choose') }}
      />
    </PortabilityShell>
  )
}