import type { ReactNode } from 'react'

import { createApiClient, readApi, resolveApiBaseUrl } from '../../../shared/api/client.ts'
import type { ApiError } from '../../../shared/api/errors.ts'
import type { SupportedLocale } from '../../../shared/i18n/locales.ts'
import type { Translator } from '../../../shared/i18n/server.ts'
import { buttonClasses } from '../../../shared/ui/button.tsx'
import { Card } from '../../../shared/ui/card.tsx'
import { PageHeader } from '../../../shared/ui/page-header.tsx'
import { StatusBadge, type StatusTone } from '../../../shared/ui/status-badge.tsx'
import { EventTimeline } from '../ui/event-timeline.tsx'
import { HydratingTimeline } from '../ui/hydrating-timeline.tsx'
import { SelectField } from '../../../shared/ui/field.tsx'
import { navigate } from '../../../framework/navigation.ts'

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

/** Known test operation protocols from the mock. */
const TEST_OPERATIONS = [
  { value: 'PRT-20261123-0001', label: 'PRT-20261123-0001 — Confirmed (BEN-001, 2 installments)' },
  { value: 'PRT-20261123-0002', label: 'PRT-20261123-0002 — Rejected (BEN-REJ, margin)' },
  { value: 'PRT-20261123-0003', label: 'PRT-20261123-0003 — Rejected (BEN-MARGIN, margin)' },
  { value: 'PRT-20261123-0004', label: 'PRT-20261123-0004 — Timeout scenario (BEN-TIMEOUT)' },
] as const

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

/**
 * The trail, read during the render.
 *
 * The read has a short fuse: when the API does not answer in time — the
 * services are waking up — the shell stays and the browser keeps asking
 * (task 5.4).
 */
export async function AuditContent({ operationId, locale, t }: AuditPageProps) {
  const client = createApiClient(resolveApiBaseUrl(), locale)
  const outcome = await readApi((signal) =>
    client.GET('/api/v1/portability-operations/{operationId}/events', {
      params: { path: { operationId } },
      signal,
    }),
  )

  if (outcome.kind === 'silence') {
    return <HydratingTimeline operationId={operationId} locale={locale} />
  }

  if (outcome.kind === 'failure') {
    return <AuditErrorState failure={outcome.failure} operationId={operationId} t={t} />
  }

  if (outcome.data.events.length === 0) {
    return <AuditState tone='neutral' label={t('audit.stateEmpty')} message={t('audit.empty')} />
  }

  return <EventTimeline events={outcome.data.events} locale={locale} t={t} />
}

/** The trail of the operation the URL named. */
export function AuditPage(props: AuditPageProps) {
  return (
    <AuditShell t={props.t}>
      <AuditContent {...props} />
    </AuditShell>
  )
}

/** The trail without an operation: the screen asks for one with a selector. */
export function AuditWithoutOperation({ t }: { readonly t: Translator }) {
  const handleSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const operationId = e.target.value
    if (operationId) {
      navigate(`/auditoria?operationId=${encodeURIComponent(operationId)}`)
    }
  }

  return (
    <AuditShell t={t}>
      <Card className='flex flex-col gap-space-md p-space-lg'>
        <StatusBadge tone='neutral'>{t('audit.stateUnknown')}</StatusBadge>
        <p className='max-w-[64ch] text-body-md text-text-secondary'>{t('audit.missingOperation')}</p>
        <SelectField
          id='operationSelect'
          label={t('audit.selectOperation')}
          placeholder={t('audit.selectOperationPlaceholder')}
          options={TEST_OPERATIONS}
          onChange={handleSelect}
        />
        <p className='text-body-sm text-text-secondary'>{t('audit.selectHint')}</p>
        <a href='/portabilidade' className={buttonClasses({ variant: 'primary' })}>
          {t('audit.create')}
        </a>
      </Card>
    </AuditShell>
  )
}
