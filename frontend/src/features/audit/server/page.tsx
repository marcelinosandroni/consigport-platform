import type { ReactNode } from 'react'

import { createApiClient, resolveApiBaseUrl } from '../../../shared/api/client.ts'
import { parseApiError, type ApiError } from '../../../shared/api/errors.ts'
import type { SupportedLocale } from '../../../shared/i18n/locales.ts'
import type { Translator } from '../../../shared/i18n/server.ts'
import { buttonClasses } from '../../../shared/ui/button.tsx'
import { Card } from '../../../shared/ui/card.tsx'
import { PageHeader } from '../../../shared/ui/page-header.tsx'
import { StatusBadge, type StatusTone } from '../../../shared/ui/status-badge.tsx'
import { Skeleton } from '../../../shared/ui/skeleton.tsx'
import { EventTimeline } from '../ui/event-timeline.tsx'
import type { OperationEvent } from '../ui/event-item.tsx'

/**
 * The trail of the operation.
 *
 * A Server Component: the trail is read on the server, during the render,
 * with the language of the cookie in the `Accept-Language`. The browser never
 * asks for the events — it only reads them. There is no editing and no
 * deletion: the trail is append-only, and the screen proves it by showing
 * every fact as it was written.
 */

export type AuditPageProps = {
  operationId: string
  locale: SupportedLocale
  t: Translator
}

/**
 * How long the render waits for the API.
 *
 * The same deadline the operation panel declares: a cold service answers
 * late, and a late answer is not a refusal. The screen renders the waking
 * fallback instead of a blank — nothing here invents an event, and the retry
 * asks the question again.
 */
export const SERVER_READ_TIMEOUT_MS = 3000

/** The abort of a timeout: the API did not answer, it is not refusing. */
const isTimeout = (cause: unknown): boolean =>
  typeof cause === 'object' &&
  cause !== null &&
  'name' in cause &&
  (cause as { readonly name: unknown }).name === 'TimeoutError'

type AuditRead =
  | { readonly events: readonly OperationEvent[] }
  | { readonly failure: ApiError }
  | { readonly timedOut: true }

/**
 * Reads the trail during the render.
 *
 * The typed client, the language of the cookie, and a deadline: the answer
 * that does not arrive in time falls back to the waking state instead of
 * breaking the screen.
 */
async function readTrail(operationId: string, locale: SupportedLocale): Promise<AuditRead> {
  const client = createApiClient(resolveApiBaseUrl(), locale)

  try {
    const { data, error } = await client.GET(
      '/api/v1/portability-operations/{operationId}/events',
      { params: { path: { operationId } }, signal: AbortSignal.timeout(SERVER_READ_TIMEOUT_MS) },
    )

    if (data === undefined) {
      return { failure: parseApiError(error) }
    }

    return { events: data.events }
  } catch (cause) {
    if (isTimeout(cause)) {
      return { timedOut: true }
    }

    throw cause
  }
}

function AuditShell({ t, children }: { readonly t: Translator; children: ReactNode }) {
  return (
    <section className='flex flex-col gap-space-lg'>
      <PageHeader
        eyebrow={t('audit.eyebrow')}
        title={t('audit.title')}
        description={t('audit.description')}
      />
      {children}
    </section>
  )
}

type AuditStateProps = {
  readonly tone: StatusTone
  readonly label: string
  readonly message: string
  readonly action?: { readonly href: string; readonly label: string }
}

function AuditState({ tone, label, message, action }: AuditStateProps) {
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

/**
 * The failure of the query.
 *
 * The message is keyed by the stable code of the contract — the catalog of
 * the interface wins — and the message of the server is the fallback.
 */
function AuditErrorState({
  failure,
  operationId,
  t,
}: {
  readonly failure: ApiError
  readonly operationId: string
  readonly t: Translator
}) {
  const message = t(`errors.${failure.code}`, failure.message)

  if (failure.code === 'OPERATION_NOT_FOUND') {
    return (
      <AuditState
        tone='neutral'
        label={t('audit.stateUnknown')}
        message={message}
        action={{ href: '/portabilidade', label: t('audit.create') }}
      />
    )
  }

  return (
    <AuditState
      tone='error'
      label={t('audit.stateError')}
      message={message}
      action={{
        href: `/auditoria?operationId=${encodeURIComponent(operationId)}`,
        label: t('common.retry'),
      }}
    />
  )
}

/** The mark of the append-only rule: a lock, not a warning. */
function LockIcon({ className }: { readonly className?: string }) {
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
      <rect x='4' y='11' width='16' height='10' rx='2' />
      <path d='M8 11V7a4 4 0 0 1 8 0v4' />
    </svg>
  )
}

/** The API did not answer in time: the screen says so and offers the retry. */
function AuditWakeState({
  operationId,
  t,
}: {
  readonly operationId: string
  readonly t: Translator
}) {
  return (
    <div className='flex flex-col gap-space-md'>
      <Card className='flex flex-col items-start gap-space-md p-space-lg'>
        <StatusBadge tone='progress'>{t('audit.wakingTitle')}</StatusBadge>
        <p className='max-w-[64ch] text-body-md text-text-secondary'>{t('audit.waking')}</p>
        <a
          href={`/auditoria?operationId=${encodeURIComponent(operationId)}`}
          className={buttonClasses({ variant: 'secondary' })}
        >
          {t('common.retry')}
        </a>
      </Card>

      {/* The trail is on its way: the shape of the screen is already here. */}
      <Card aria-busy='true' className='flex flex-col gap-space-md p-space-lg'>
        <p
          role='status'
          className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'
        >
          {t('audit.sequence')}
        </p>
        <div className='flex flex-col gap-space-sm'>
          <Skeleton className='h-4 w-40' />
          <Skeleton className='h-4 w-full' />
          <Skeleton className='h-4 w-2/3' />
        </div>
      </Card>
    </div>
  )
}

/** The trail, read during the render. */
export async function AuditContent({ operationId, locale, t }: AuditPageProps) {
  const read = await readTrail(operationId, locale)

  if ('timedOut' in read) {
    return <AuditWakeState operationId={operationId} t={t} />
  }

  if ('failure' in read) {
    return <AuditErrorState failure={read.failure} operationId={operationId} t={t} />
  }

  const { events } = read

  if (events.length === 0) {
    return <AuditState tone='neutral' label={t('audit.stateEmpty')} message={t('audit.empty')} />
  }

  // The whole file, exactly as the ledger wrote it: the export carries the
  // same events the screen shows, and nothing the screen does not have.
  const exportHref = `data:application/json;charset=utf-8,${encodeURIComponent(
    JSON.stringify({ operationId, events }, null, 2),
  )}`

  return (
    <div className='flex flex-col gap-space-md'>
      <EventTimeline events={events} locale={locale} t={t} />

      <div className='flex flex-wrap items-center justify-between gap-space-md rounded border border-border-subtle bg-surface-raised p-space-md'>
        <p className='flex max-w-[64ch] items-center gap-space-sm text-body-sm text-text-secondary'>
          <LockIcon className='size-4 shrink-0 text-text-secondary' />
          {t('audit.immutableNote')}
        </p>
        <div className='flex flex-wrap items-center gap-space-md'>
          <a
            href={exportHref}
            download={`trilha-${operationId}.json`}
            className={buttonClasses({ variant: 'secondary' })}
          >
            {t('audit.export')}
          </a>
          <a href='/' className={buttonClasses({ variant: 'primary' })}>
            {t('audit.backHome')}
          </a>
        </div>
      </div>
    </div>
  )
}

/** The trail of the operation the URL named. */
export function AuditPage(props: AuditPageProps) {
  return (
    <AuditShell t={props.t}>
      <AuditContent {...props} />
    </AuditShell>
  )
}

/** The trail without an operation: the screen asks for one. */
export function AuditWithoutOperation({ t }: { readonly t: Translator }) {
  return (
    <AuditShell t={t}>
      <AuditState
        tone='neutral'
        label={t('audit.stateUnknown')}
        message={t('audit.missingOperation')}
        action={{ href: '/portabilidade', label: t('audit.create') }}
      />
    </AuditShell>
  )
}