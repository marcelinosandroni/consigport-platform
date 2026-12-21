'use client'

import { useEffect, useState } from 'react'

import { createApiClient, resolveApiBaseUrl } from '../../../shared/api/client.ts'
import { parseApiError } from '../../../shared/api/errors.ts'
import { createTranslator } from '../../../shared/i18n/server.ts'
import { DEFAULT_LOCALE, type SupportedLocale } from '../../../shared/i18n/locales.ts'
import { buttonClasses } from '../../../shared/ui/button.tsx'
import { Card } from '../../../shared/ui/card.tsx'
import { JourneyStepper } from '../../../shared/ui/journey-stepper.tsx'
import { PageHeader } from '../../../shared/ui/page-header.tsx'
import { StatusBadge, type StatusTone } from '../../../shared/ui/status-badge.tsx'
import { ReceivingAccountForm } from './receiving-account-form.tsx'
import { SavingsSimulator } from './savings-simulator.tsx'

type Installment = {
  installmentId: string
  agreementId: string
  amount: number
  discountDate: string
  status: string
}

const PLATFORM_CURRENCY = 'BRL'

const formatMoney = (amount: number, locale: string): string =>
  new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: PLATFORM_CURRENCY,
    currencyDisplay: 'narrowSymbol',
  }).format(amount)

const sumAmounts = (amounts: readonly number[]): number =>
  amounts.reduce((total, amount) => total + Math.round(amount * 100), 0) / 100

const formatDate = (dateString: string, locale: string): string =>
  new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date(dateString))

const agendaHref = (beneficiaryId: string): string =>
  `/agenda?beneficiaryId=${encodeURIComponent(beneficiaryId)}`

function PortabilityShell({ t, children }: { t: (key: string, fallback?: string) => string; children: React.ReactNode }) {
  return (
    <section className='flex flex-col gap-space-lg'>
      <JourneyStepper t={t} current={4} />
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

function SelectionSummary({ installments, missingCount, total, beneficiaryId, locale, t }: { installments: readonly Installment[]; missingCount: number; total: number | undefined; beneficiaryId: string; locale: SupportedLocale; t: (key: string, fallback?: string) => string }) {
  return (
    <Card className='flex flex-col gap-space-md p-space-md'>
      <div className='flex flex-wrap items-baseline justify-between gap-space-sm'>
        <h2 className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>{t('portability.selection')}</h2>
        <a href={agendaHref(beneficiaryId)} className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary hover:text-primary'>{t('portability.changeSelection')}</a>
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

export function PortabilityClientContent({ t }: { t: (key: string, fallback?: string) => string }) {
  const [state, setState] = useState<{
    beneficiaryId: string | undefined
    agreementId: string | undefined
    installmentIds: readonly string[] | undefined
    locale: SupportedLocale | undefined
    loading: boolean
    error: string | undefined
    beneficiaryData: { installments: readonly Installment[]; beneficiaryId: string } | undefined
  }>({
    beneficiaryId: undefined,
    agreementId: undefined,
    installmentIds: undefined,
    locale: undefined,
    loading: true,
    error: undefined,
    beneficiaryData: undefined,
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
        beneficiaryData: undefined,
      })
      return
    }

    const client = createApiClient(resolveApiBaseUrl(), 'pt-BR')
    client
      .GET('/api/v1/beneficiaries/{beneficiaryId}/agenda', {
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
            beneficiaryData: undefined,
          })
          return
        }

        const selected = installmentIds.flatMap((installmentId) => {
          const installment = data.installments.find((candidate) => candidate.installmentId === installmentId)
          return installment === undefined ? [] : [installment]
        })

        setState({
          beneficiaryId,
          agreementId,
          installmentIds,
          locale: 'pt-BR',
          loading: false,
          error: undefined,
          beneficiaryData: { installments: selected, beneficiaryId },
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
          beneficiaryData: undefined,
        })
      })
  }, [])

  if (state.loading) {
    return (
      <PortabilityShell t={t}>
        <PortabilityState tone='neutral' label={t('portability.stateEmpty')} message={t('portability.carregando')} />
      </PortabilityShell>
    )
  }

  if (state.error) {
    return (
      <PortabilityShell t={t}>
        <PortabilityState tone='error' label={t('portability.failed')} message={state.error} />
      </PortabilityShell>
    )
  }

  if (!state.beneficiaryData) {
    return (
      <PortabilityShell t={t}>
        <PortabilityState tone='neutral' label={t('portability.stateEmpty')} message={t('portability.staleSelection')} />
      </PortabilityShell>
    )
  }

  const { installments, beneficiaryId } = state.beneficiaryData
  // The attempt travels in the state next to the agenda read: the ids of
  // the selection and the agreement it belongs to.
  const installmentIds = state.installmentIds ?? []
  const agreementId = state.agreementId ?? ''

  return (
    <PortabilityShell t={t}>
      <SelectionSummary installments={installments} missingCount={installmentIds.length - installments.length} total={sumAmounts(installments.map((i) => i.amount))} beneficiaryId={beneficiaryId} locale={state.locale ?? 'pt-BR'} t={t} />
      <ReceivingAccountForm beneficiaryId={beneficiaryId} agreementId={agreementId ?? ''} installmentIds={installmentIds}>
        <SavingsSimulator installments={installments} locale={state.locale ?? 'pt-BR'} t={t} />
      </ReceivingAccountForm>
    </PortabilityShell>
  )
}

export function PortabilityPage() {
  const t = createTranslator(DEFAULT_LOCALE)
  // The content owns the shell in every state it can render — wrapping it
  // here would draw the title and the description twice on the screen.
  return <PortabilityClientContent t={t} />
}

export function PortabilityWithoutSelection() {
  const t = createTranslator(DEFAULT_LOCALE)
  return (
    <PortabilityShell t={t}>
      <PortabilityState tone='neutral' label={t('portability.stateEmpty')} message={t('portability.noSelection')} action={{ href: '/agenda', label: t('portability.choose') }} />
    </PortabilityShell>
  )
}
