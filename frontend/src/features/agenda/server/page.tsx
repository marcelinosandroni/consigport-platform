import type { ReactNode } from 'react'

import { createApiClient, resolveApiBaseUrl } from '../../../shared/api/client.ts'
import { ApiError, parseApiError } from '../../../shared/api/errors.ts'
import type { SupportedLocale } from '../../../shared/i18n/locales.ts'
import type { Translator } from '../../../shared/i18n/server.ts'
import { Skeleton } from '../../../shared/ui/skeleton.tsx'
import { buttonClasses } from '../../../shared/ui/button.tsx'
import { Card } from '../../../shared/ui/card.tsx'
import { PageHeader } from '../../../shared/ui/page-header.tsx'
import { StatusBadge, type StatusTone } from '../../../shared/ui/status-badge.tsx'
import { InstallmentTable, type AgendaInstallment } from '../ui/installment-table.tsx'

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

/** The abort the timeout raises, named by the platform it comes from. */
const isTimeout = (cause: unknown): boolean =>
  typeof cause === 'object' && cause !== null && 'name' in cause && cause.name === 'TimeoutError'

/**
 * Reads the agenda of the beneficiary during the render.
 *
 * The timeout is an `AbortSignal.timeout`: past the budget the read gives up
 * and the page falls back to the waking shell — a render that never happened
 * is a screen the reader never saw, and a cold service must not cost the
 * first paint.
 */
export const readAgenda = async (
  beneficiaryId: string,
  locale: SupportedLocale,
  timeoutMs: number = AGENDA_FETCH_TIMEOUT_MS,
): Promise<AgendaRead> => {
  const client = createApiClient(resolveApiBaseUrl(), locale)

  try {
    const { data, error } = await client.GET('/api/v1/beneficiaries/{beneficiaryId}/agenda', {
      params: { path: { beneficiaryId } },
      signal: AbortSignal.timeout(timeoutMs),
    })

    if (data === undefined) {
      return { kind: 'failure', failure: parseApiError(error) }
    }

    return { kind: 'ready', installments: data.installments, beneficiaryId: data.beneficiaryId }
  } catch (cause) {
    if (isTimeout(cause)) {
      return { kind: 'waking' }
    }

    // A failure the contract does not describe — DNS, refused connection,
    // aborted request — is still an INTERNAL_ERROR the screen must name.
    return {
      kind: 'failure',
      failure: new ApiError({
        code: 'INTERNAL_ERROR',
        message: cause instanceof Error ? cause.message : 'The agenda could not be read.',
        locale,
        timestamp: new Date().toISOString(),
        path: `/api/v1/beneficiaries/${beneficiaryId}/agenda`,
        details: [],
      }),
    }
  }
}

export type AgendaPageProps = {
  beneficiaryId: string
  locale: SupportedLocale
  t: Translator
}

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
 * The shell is complete and the skeleton holds the shape of the data, so the
 * reader never meets a white screen while a cold backend takes its first
 * breath. The wake itself — the probe, the estimate and the hydration of the
 * real data on the client — belongs to the shell (task 5.4); this is the
 * honest fallback the server render can give on its own.
 */
export function AgendaWaking({ t }: { t: Translator }) {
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
      <AgendaSkeleton />
    </div>
  )
}

/** The columns the table will have, holding their place while the data wakes. */
const SKELETON_COLUMNS = ['w-12', 'flex-1', 'w-24', 'w-20', 'w-28', 'w-24'] as const

/**
 * The shape of the agenda, drawn before the agenda exists.
 *
 * The skeleton mirrors the real screen — the table module on the left, the
 * summary on the right — so nothing moves when the data lands.
 */
function AgendaSkeleton() {
  return (
    <div className='flex flex-col gap-space-lg lg:flex-row lg:items-start'>
      <div className='flex min-w-0 flex-1 flex-col gap-space-md'>
        <div className='flex items-center justify-between gap-space-md rounded-lg border border-border-subtle bg-surface-raised px-space-md py-space-sm'>
          <Skeleton className='h-3 w-2/5' />
          <Skeleton className='h-3 w-16' />
        </div>
        <div className='rounded-lg border border-border-subtle bg-surface-raised p-space-md'>
          <div className='flex items-center gap-space-md border-b border-border-subtle pb-space-sm'>
            {SKELETON_COLUMNS.map((width, index) => (
              <Skeleton key={index} className={['h-3', width].join(' ')} />
            ))}
          </div>
          {[0, 1, 2].map((row) => (
            <div
              key={row}
              className='flex items-center gap-space-md border-b border-border-subtle py-space-sm last:border-b-0'
            >
              <Skeleton className='size-5 rounded-sm' />
              <Skeleton className='h-4 flex-1' />
            </div>
          ))}
        </div>
      </div>

      <Card className='flex flex-col gap-space-md p-space-md lg:w-96'>
        <Skeleton className='h-3 w-2/5' />
        <div className='flex flex-col gap-space-xs rounded-lg border border-border-subtle bg-surface-base p-space-md'>
          <Skeleton className='h-3 w-1/3' />
          <Skeleton className='h-10 w-2/3' />
        </div>
        <Skeleton className='h-3 w-full' />
        <Skeleton className='h-3 w-4/5' />
        <Skeleton className='h-11 w-full rounded' />
        <Skeleton className='h-11 w-full rounded' />
      </Card>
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
    return <AgendaWaking t={t} />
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

/** The agenda without a beneficiary: the screen asks for one and points to the consent. */
export function AgendaWithoutBeneficiary({ t }: { t: Translator }) {
  return (
    <AgendaShell t={t}>
      <AgendaState
        tone='neutral'
        label={t('agenda.stateUnknown')}
        message={t('agenda.missingBeneficiary')}
        action={{ href: '/autorizacao', label: t('agenda.authorize') }}
      />
    </AgendaShell>
  )
}