import type { ReactNode } from 'react'

import { createApiClient, readApi, resolveApiBaseUrl } from '../../../shared/api/client.ts'
import { ApiError } from '../../../shared/api/errors.ts'
import type { SupportedLocale } from '../../../shared/i18n/locales.ts'
import type { Translator } from '../../../shared/i18n/server.ts'
import { buttonClasses } from '../../../shared/ui/button.tsx'
import { Card } from '../../../shared/ui/card.tsx'
import { PageHeader } from '../../../shared/ui/page-header.tsx'
import { StatusBadge, type StatusTone } from '../../../shared/ui/status-badge.tsx'
import { HydratingAgenda } from '../ui/hydrating-agenda.tsx'
import { InstallmentTable, type AgendaInstallment } from '../ui/installment-table.tsx'
import { SelectField } from '../../../shared/ui/field.tsx'
import { navigate } from '../../../framework/navigation.ts'

/**
 * The agenda of the beneficiary.
 *
 * A Server Component: the agenda is read on the server, during the render,
 * with the language of the cookie in the `Accept-Language`. The browser never
 * asks for the schedule — it only chooses the installments.
 */

/**
 * How long the server waits for the API before deciding the services are
 * waking.
 *
 * The Render free plan spins the backend down: the first request of a cold
 * service can take longer than a reader is willing to stare at a spinner.
 * Three seconds is the budget of the *first* answer — past it the screen
 * shows the waking shell instead of blocking the render, and the data is
 * hydrated on the client once the service answers (task 5.4).
 */
export const AGENDA_FETCH_TIMEOUT_MS = 3000

/** The shape of the read: the data, the waking state, or the failure. */
export type AgendaRead =
  | { kind: 'ready'; installments: readonly AgendaInstallment[]; beneficiaryId: string }
  | { kind: 'waking' }
  | { kind: 'failure'; failure: ApiError }

export const readAgenda = async (
  beneficiaryId: string,
  locale: SupportedLocale,
  timeoutMs: number = AGENDA_FETCH_TIMEOUT_MS,
): Promise<AgendaRead> => {
  const client = createApiClient(resolveApiBaseUrl(), locale)
  const outcome = await readApi(
    (signal) =>
      client.GET('/api/v1/beneficiaries/{beneficiaryId}/agenda', {
        params: { path: { beneficiaryId } },
        signal,
      }),
    timeoutMs,
  )

  // A sleeping service and a request that outgrew its fuse land here: the
  // screen keeps its shape and the browser takes over the asking (5.4).
  if (outcome.kind === 'silence') {
    return { kind: 'waking' }
  }

  if (outcome.kind === 'failure') {
    return { kind: 'failure', failure: outcome.failure }
  }

  return { kind: 'ready', installments: outcome.data.installments, beneficiaryId: outcome.data.beneficiaryId }
}

export type AgendaPageProps = {
  beneficiaryId: string
  locale: SupportedLocale
  t: Translator
}

/** Known test beneficiaries from the mock (SeedData). */
const TEST_BENEFICIARIES = [
  { value: 'BEN-001', label: 'BEN-001 (AGR-001, AGR-002) — Happy path' },
  { value: 'BEN-REJ', label: 'BEN-REJ (AGR-003) — Rejected scenario' },
  { value: 'BEN-MARGIN', label: 'BEN-MARGIN (AGR-004) — Margin exceeded' },
  { value: 'BEN-TIMEOUT', label: 'BEN-TIMEOUT (AGR-005) — Timeout scenario' },
] as const

function AgendaShell({ t, children }: { t: Translator; children: ReactNode }) {
  return (
    <section className='flex flex-col gap-space-lg'>
      <PageHeader
        eyebrow={t('agenda.eyebrow')}
        title={t('agenda.title')}
        description={t('agenda.description')}
      />
      {children}
    </section>
  )
}

type AgendaStateProps = {
  tone: StatusTone
  label: string
  message: string
  action?: { href: string; label: string }
}

/**
 * A state of the agenda: the empty one, the forbidden one, the failure.
 *
 * The screen always says something. An agenda that could not be read is not
 * a blank page: it names the state and offers the way out.
 */
function AgendaState({ tone, label, message, action }: AgendaStateProps) {
  return (
    <Card className='flex flex-col items-start gap-space-md p-space-lg'>
      <StatusBadge tone={tone}>{label}</StatusBadge>
      <p className='max-w-[64ch] text-body-md text-text-secondary'>{message}</p>
      {action ? (
        <a href={action.href} className={buttonClasses({ variant: 'primary' })}>
          {action.label}
        </a>
      ) : null}
    </Card>
  )
}

/**
 * The failure of the agenda.
 *
 * The message is keyed by the stable code of the contract — the catalog of
 * the interface wins — and the message of the server is the fallback, so the
 * screen still speaks when the catalog does not know the code.
 */
function AgendaErrorState({
  failure,
  beneficiaryId,
  t,
}: {
  failure: ApiError
  beneficiaryId: string
  t: Translator
}) {
  const message = t(`errors.${failure.code}`, failure.message)

  if (failure.code === 'AUTHORIZATION_REQUIRED') {
    return (
      <AgendaState
        tone='technical'
        label={t('agenda.stateForbidden')}
        message={message}
        action={{ href: '/autorizacao', label: t('agenda.authorize') }}
      />
    )
  }

  if (failure.code === 'BENEFICIARY_NOT_FOUND' || failure.code === 'AUTHORIZATION_NOT_FOUND') {
    return <AgendaState tone='neutral' label={t('agenda.stateUnknown')} message={message} />
  }

  return (
    <AgendaState
      tone='error'
      label={t('agenda.stateError')}
      message={message}
      action={{
        href: `/agenda?beneficiaryId=${encodeURIComponent(beneficiaryId)}`,
        label: t('common.retry'),
      }}
    />
  )
}

/**
 * The agenda while the services wake.
 *
 * The shell is complete — the reader never meets a white screen while a cold
 * backend takes its first breath — and the island keeps asking the API every
 * two seconds: with data the real agenda appears, with a mapped error the
 * screen names what the API said, and while the silence holds the skeleton
 * keeps the shape (tasks 5.3 and 5.4).
 */
export function AgendaWaking({
  t,
  beneficiaryId,
  locale,
}: AgendaPageProps) {
  return (
    <div className='flex flex-col gap-space-md' role='status'>
      <Card className='flex flex-wrap items-center gap-x-space-md gap-y-space-xs p-space-md'>
        <span className='flex items-center gap-space-sm'>
          <span aria-hidden='true' className='size-2 animate-pulse rounded-full bg-secondary' />
          <span className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
            {t('agenda.stateWaking')}
          </span>
        </span>
        <p className='text-body-sm text-text-secondary'>{t('agenda.waking')}</p>
      </Card>
      <HydratingAgenda beneficiaryId={beneficiaryId} locale={locale} />
    </div>
  )
}

/**
 * The agenda itself, read during the render.
 *
 * The states are decided by the code of the error, not by the HTTP status:
 * the same status carries different codes depending on the route.
 */
export async function AgendaContent({ beneficiaryId, locale, t }: AgendaPageProps) {
  const read = await readAgenda(beneficiaryId, locale)

  if (read.kind === 'waking') {
    return <AgendaWaking beneficiaryId={beneficiaryId} locale={locale} t={t} />
  }

  if (read.kind === 'failure') {
    return <AgendaErrorState failure={read.failure} beneficiaryId={beneficiaryId} t={t} />
  }

  if (read.installments.length === 0) {
    return <AgendaState tone='neutral' label={t('agenda.stateEmpty')} message={t('agenda.empty')} />
  }

  return <InstallmentTable installments={read.installments} beneficiaryId={read.beneficiaryId} />
}

/** The agenda of a beneficiary that the URL named. */
export function AgendaPage(props: AgendaPageProps) {
  return (
    <AgendaShell t={props.t}>
      <AgendaContent {...props} />
    </AgendaShell>
  )
}

/** The agenda without a beneficiary: the screen asks for one with a selector. */
export function AgendaWithoutBeneficiary({ t }: { t: Translator }) {
  const handleSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const beneficiaryId = e.target.value
    if (beneficiaryId) {
      navigate(`/agenda?beneficiaryId=${encodeURIComponent(beneficiaryId)}`)
    }
  }

  return (
    <AgendaShell t={t}>
      <Card className='flex flex-col gap-space-md p-space-lg'>
        <StatusBadge tone='neutral'>{t('agenda.stateUnknown')}</StatusBadge>
        <p className='max-w-[64ch] text-body-md text-text-secondary'>{t('agenda.missingBeneficiary')}</p>
        <SelectField
          id='beneficiarySelect'
          label={t('agenda.selectBeneficiary')}
          placeholder={t('agenda.selectBeneficiaryPlaceholder')}
          options={TEST_BENEFICIARIES}
          onChange={handleSelect}
        />
        <p className='text-body-sm text-text-secondary'>{t('agenda.selectHint')}</p>
        <a href='/autorizacao' className={buttonClasses({ variant: 'primary' })}>
          {t('agenda.authorize')}
        </a>
      </Card>
    </AgendaShell>
  )
}