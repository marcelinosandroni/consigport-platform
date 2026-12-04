'use client'

import { useEffect, useState } from 'react'

import { createApiClient, resolveApiBaseUrl } from '../../shared/api/client.ts'
import { parseApiError, type ApiError } from '../../shared/api/errors.ts'
import type { components } from '../../../shared/api/schema.ts'
import { formatDate, formatMoney, sumAmounts } from '../../../shared/format/money.ts'
import type { SupportedLocale } from '../../../shared/i18n/locales.ts'
import type { Translator } from '../../../shared/i18n/server.ts'
import { buttonClasses } from '../../../shared/ui/button.tsx'
import { Card } from '../../../shared/ui/card.tsx'
import { PageHeader } from '../../../shared/ui/page-header.tsx'
import { StatusBadge, type StatusTone } from '../../../shared/ui/status-badge.tsx'
import { ReceivingAccountForm } from './receiving-account-form.tsx'
import { SavingsSimulator } from './savings-simulator.tsx'

/** The installment as the public contract publishes it. */
type Installment = components['schemas']['Installment']

export type PortabilityClientProps = {
  beneficiaryId: string
  agreementId: string
  installmentIds: readonly string[]
  locale: SupportedLocale
  t: Translator
}

const agendaHref = (beneficiaryId: string): string =>
  `/agenda?beneficiaryId=${encodeURIComponent(beneficiaryId)}`

function PortabilityShell({ t, children }: { t: Translator; children: React.ReactNode }) {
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

function PortabilityState({ tone, label, message, action }: { tone: StatusTone; label: string; message: string; action?: { href: string; label: string } }) {
  return (
    <Card className='flex flex-col items-start gap-space-md p-space-lg'>
      <StatusBadge tone={tone}>{label}</StatusBadge>
      <p className='max-w-[64ch] text-body-md text-text-secondary'>{message}</p>
      {action !== undefined ? (
        <a href={action.href} className={buttonClasses({ variant: 'primary' })}>{action.label}</a>
      ) : null}
    </Card>
  )
}

function SelectionSummary({ installments, missingCount, total, beneficiaryId, locale, t }: { installments: readonly Installment[]; missingCount: number; total: number | undefined; beneficiaryId: string; locale: SupportedLocale; t: Translator }) {
  return (
    <Card className='flex flex-col gap-space-md p-space-md'>
      <div className='flex flex-wrap items-baseline justify-between gap-space-sm'>
        <h2 className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>{t('portability.selection')}</h2>
        <a href={agendaHref(beneficiaryId)} className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary hover:text-primary'>
          {t('portability.changeSelection')}
        </a>
      </div>

      <ul className='flex flex-wrap gap-space-sm'>
        {installments.map((installment) => (
          <li key={installment.installmentId} className='flex flex-col gap-space-xs rounded border border-primary/40 bg-primary/8 px-space-sm py-space-xs'>
            <span className='font-mono text-label-mono uppercase tracking-[0.06em] text-primary'>{installment.installmentId} · {installment.agreementId}</span>
            <span className='text-body-sm text-text-secondary'>{formatMoney(installment.amount, locale)} · {formatDate(installment.discountDate, locale)}</span>
          </li>
        ))}
      </ul>

      {missingCount > 0 ? (
        <p className='text-body-sm text-text-secondary'>{t('portability.staleSelection')}</p>
      ) : null}

      {total !== undefined ? (
        <div className='flex flex-wrap items-baseline justify-between gap-space-sm'>
          <span className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>{t('portability.total')}</span>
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
export async function PortabilityContent({ beneficiaryId, agreementId, installmentIds, locale, t }: { beneficiaryId: string; agreementId: string; installmentIds: readonly string[]; locale: SupportedLocale; t: Translator }) {
  const client = createApiClient(resolveApiBaseUrl(), locale)
  const { data, error } = await client.GET('/api/v1/beneficiaries/{beneficiaryId}/agenda', {
    params: { path: { beneficiaryId } },
  })

  if (data === undefined) {
    return (
      <PortabilityErrorState failure={parseApiError(error)} retryHref={`/portabilidade?beneficiaryId=${encodeURIComponent(beneficiaryId)}&agreementId=${encodeURIComponent(agreementId)}&installments=${encodeURIComponent(installmentIds.join(','))}`} t={t} />
    )
  }

  const selected = installmentIds.flatMap((installmentId) => {
    const installment = data.installments.find((candidate) => candidate.installmentId === installmentId)
    return installment === undefined ? [] : [installment]
  })

  if (selected.length === 0) {
    return (
      <PortabilityState tone='neutral' label={t('portability.stateEmpty')} message={t('portability.staleSelection')} action={{ href: agendaHref(beneficiaryId), label: t('portability.choose') }} />
    )
  }

  const amounts = selected.map((installment) => installment.amount)

  return (
    <>
      <SelectionSummary installments={selected} missingCount={installmentIds.length - selected.length} total={sumAmounts(amounts)} beneficiaryId={beneficiaryId} locale={locale} t={t} />

      <ReceivingAccountForm beneficiaryId={beneficiaryId} agreementId={agreementId} installmentIds={installmentIds}>
        <SavingsSimulator installments={selected} locale={locale} t={t} />
      </ReceivingAccountForm>
    </>
  )
}

function PortabilityErrorState({ failure, retryHref, t }: { failure: ApiError; retryHref: string; t: Translator }) {
  const message = t(`errors.${failure.code}`, failure.message)

  if (failure.code === 'AUTHORIZATION_REQUIRED' || failure.code === 'AUTHORIZATION_NOT_FOUND') {
    return (
      <PortabilityState tone='technical' label={t('portability.stateEmpty')} message={message} action={{ href: '/autorizacao', label: t('agenda.authorize') }} />
    )
  }

  if (failure.code === 'BENEFICIARY_NOT_FOUND') {
    return <PortabilityState tone='neutral' label={t('portability.stateEmpty')} message={message} />
  }

  return (
    <PortabilityState tone='error' label={t('portability.failed')} message={message} action={{ href: retryHref, label: t('common.retry') }} />
  )
}

/** The page that reads during the render. */
export function PortabilityPage({ t }: { t: Translator }) {
  // This is a client component: it reads query params from the URL and fetches data on the client.
  // This avoids SSR serialization issues with client components.
  return (
    <PortabilityShell t={t}>
      <PortabilityClientContent t={t} />
    </PortabilityShell>
  )
}

function PortabilityClientContent({ t }: { t: Translator }) {
  const [state, setState] = useState<{
    beneficiaryId: string | undefined
    agreementId: string | undefined
    installmentIds: readonly string[] | undefined
    locale: SupportedLocale | undefined
    loading: boolean
    error: string | undefined
    content: React.ReactNode | undefined
  }>({
    beneficiaryId: undefined,
    agreementId: undefined,
    installmentIds: undefined,
    locale: undefined,
    loading: true,
    error: undefined,
    content: undefined,
  })

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search)
    const beneficiaryId = urlParams.get('beneficiaryId')
    const agreementId = urlParams.get('agreementId')
    const installmentIdsParam = urlParams.get('installments')
    const installmentIds = installmentIdsParam ? installmentIdsParam.split(',') : []

    if (!beneficiaryId || !agreementId || installmentIds.length === 0) {
      setState({
        beneficiaryId: undefined,
        agreementId: undefined,
        installmentIds: undefined,
        locale: undefined,
        loading: false,
        error: 'Parâmetros ausentes',
        content: undefined,
      })
      return
    }

    const client = createApiClient(resolveApiBaseUrl(), 'pt-BR')
    client
      .GET(`/api/v1/beneficiaries/${beneficiaryId}/agenda`, {
        params: { path: { beneficiaryId } },
      })
      .then(({ data, error }) => {
        if (data === undefined) {
          setState({
            beneficiaryId,
            agreementId,
            installmentIds,
            locale: 'pt-BR',
            loading: false,
            error: parseApiError(error).message,
            content: (
              <PortabilityState
                tone='neutral'
                label='Nenhuma parcela encontrada'
                message='Nenhuma parcela encontrada para este beneficiário.'
                action={{ href: agendaHref(beneficiaryId), label: 'Escolher parcelas' }}
              />
            )
          )
          return
        }

        const selected = installmentIds.flatMap((installmentId) => {
          const installment = data.installments.find((candidate) => candidate.installmentId === installmentId)
          return installment === undefined ? [] : [installment]
        })

        if (selected.length === 0) {
          setState({
            beneficiaryId,
            agreementId,
            installmentIds,
            locale: 'pt-BR',
            loading: false,
            error: undefined,
            content: (
              <PortabilityState
                tone='neutral'
                label={t('portability.stateEmpty')}
                message={t('portability.staleSelection')}
                action={{ href: agendaHref(beneficiaryId), label: t('portability.choose') }}
              />
            )
          )
          return
        }

        const amounts = selected.map((installment) => installment.amount)
        const total = sumAmounts(amounts)

        setState({
          beneficiaryId,
          agreementId,
          installmentIds,
          locale: 'pt-BR',
          loading: false,
          error: undefined,
          content: (
            <>
              <SelectionSummary
                installments={selected}
                missingCount={installmentIds.length - selected.length}
                total={total}
                beneficiaryId={beneficiaryId}
                locale={locale}
                t={t}
              />

              <ReceivingAccountForm beneficiaryId={beneficiaryId} agreementId={agreementId} installmentIds={installmentIds}>
                <SavingsSimulator installments={selected} locale={locale} t={t} />
              </ReceivingAccountForm>
            </>
          )
        })
      })
      .catch((err) => {
        setState({
          beneficiaryId,
          agreementId,
          installmentIds,
          locale: 'pt-BR',
          loading: false,
          error: err.message,
          content: (
            <PortabilityState tone='error' label={t('portability.failed')} message={err.message} />
          )
        })
      })
  }, [])

  if (state.loading) {
    return (
      <PortabilityState tone='neutral' label={t('portability.stateEmpty')} message={t('portability.carregando')} />
    )
  }

  if (state.error) {
    return (
      <PortabilityState tone='error' label={t('portability.failed')} message={state.error} />
    )
  }

  return state.content
}

/** The page that reads during the render. */
export function PortabilityPage(props: PortabilityPageProps) {
  return (
    <PortabilityShell t={props.t}>
      <PortabilityClientContent t={props.t} />
    </PortabilityShell>
  )
}
