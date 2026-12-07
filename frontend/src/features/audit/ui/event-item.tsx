import type { ReactNode } from 'react'

import type { components } from '../../../shared/api/schema.ts'
import { formatDateTime } from '../../../shared/format/date.ts'
import { statusLabelKey } from '../../../shared/format/status.ts'
import type { SupportedLocale } from '../../../shared/i18n/locales.ts'
import type { Translator } from '../../../shared/i18n/server.ts'
import type { StatusTone } from '../../../shared/ui/status-badge.tsx'

/**
 * One event of the trail.
 *
 * The trail is append-only: there is nothing to edit and nothing to delete,
 * so the component is read-only and needs no browser at all. It is rendered
 * by the server, with the translator of the language the reader chose.
 *
 * The event is a node on a hairline rail: the icon says what kind of event
 * it was, the chip names it, and the time says when. Everything the event
 * carries is on the card — the collapsed state has to be enough, because the
 * detail is only for the reader who wants the whole answer of the Central.
 */

/** The event as the public contract publishes it. */
export type OperationEvent = components['schemas']['OperationEvent']

/** The stage of the portability an event belongs to. */
export type EventStage = 'created' | 'submitted' | 'followUp' | 'concluded' | 'failed'

const STAGE_BY_EVENT_TYPE: Record<string, EventStage> = {
  OPERATION_CREATED: 'created',
  OPERATION_SUBMITTED: 'submitted',
  POLL_ATTEMPT: 'followUp',
  OPERATION_CONFIRMED: 'concluded',
  ACCOUNT_UPDATED: 'concluded',
  OPERATION_COMPLETED: 'concluded',
  OPERATION_REJECTED: 'failed',
  INTEGRATION_FAILED: 'failed',
}

/** An event the contract adds tomorrow belongs to the follow-up stage. */
export const eventStage = (event: OperationEvent): EventStage =>
  STAGE_BY_EVENT_TYPE[event.eventType] ?? 'followUp'

const STAGE_KEYS: Record<EventStage, string> = {
  created: 'audit.stageCreated',
  submitted: 'audit.stageSubmitted',
  followUp: 'audit.stageFollowUp',
  concluded: 'audit.stageConcluded',
  failed: 'audit.stageFailed',
}

/** The catalog key of the name of a stage. */
export const stageKey = (stage: EventStage): string => STAGE_KEYS[stage]

/**
 * Fills a catalog template by hand.
 *
 * The pages are Server Components: the translator is a plain walk of the
 * catalog, so a `{{count}}` stays literal until the caller replaces it.
 */
export const fillTemplate = (template: string, token: string, value: number | string): string =>
  template.replace(token, String(value))

/** The tone of the node of each kind of event. */
const NODE_TONES: Record<string, StatusTone> = {
  OPERATION_CREATED: 'neutral',
  OPERATION_SUBMITTED: 'success',
  POLL_ATTEMPT: 'neutral',
  OPERATION_CONFIRMED: 'success',
  OPERATION_REJECTED: 'error',
  ACCOUNT_UPDATED: 'success',
  OPERATION_COMPLETED: 'success',
  INTEGRATION_FAILED: 'error',
}

const NODE_TONE_CLASSES: Record<StatusTone, string> = {
  neutral: 'border-border-subtle text-text-secondary',
  progress: 'border-primary/40 text-primary',
  success: 'border-secondary/40 text-secondary',
  technical: 'border-tertiary/40 text-tertiary',
  error: 'border-error/40 text-error',
}

/** The shape of each kind of event, drawn with the colour of its tone. */
const ICON_PATHS: Record<string, ReactNode> = {
  OPERATION_CREATED: (
    <>
      <path d='M12 5v14' />
      <path d='M5 12h14' />
    </>
  ),
  OPERATION_SUBMITTED: (
    <>
      <path d='M5 12h14' />
      <path d='m13 6 6 6-6 6' />
    </>
  ),
  POLL_ATTEMPT: (
    <>
      <path d='M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8' />
      <path d='M21 3v5h-5' />
    </>
  ),
  OPERATION_CONFIRMED: <path d='M20 6 9 17l-5-5' />,
  OPERATION_REJECTED: (
    <>
      <path d='M18 6 6 18' />
      <path d='m6 6 12 12' />
    </>
  ),
  ACCOUNT_UPDATED: (
    <>
      <rect x='2' y='5' width='20' height='14' rx='2' />
      <path d='M2 10h20' />
    </>
  ),
  OPERATION_COMPLETED: (
    <>
      <circle cx='12' cy='12' r='9' />
      <path d='m8.5 12.5 2.5 2.5 4.5-5' />
    </>
  ),
  INTEGRATION_FAILED: (
    <>
      <path d='M12 3 2.5 20h19L12 3z' />
      <path d='M12 9v4' />
      <path d='M12 17h.01' />
    </>
  ),
}

function EventIcon({ eventType, className }: { readonly eventType: string; readonly className?: string }) {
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
      data-event-type={eventType}
    >
      {ICON_PATHS[eventType] ?? <circle cx='12' cy='12' r='9' />}
    </svg>
  )
}

export type EventItemProps = {
  readonly event: OperationEvent
  readonly locale: SupportedLocale
  readonly t: Translator
  /** The name of the stage, shown only where a stage begins. */
  readonly stageLabel?: string
  /** The number of the query, repeated as the Central keeps processing. */
  readonly attempt?: number
  /** The last event of the trail: the one the whole story was about. */
  readonly final?: boolean
}

/** The label of a status: the catalog of the feature, or the raw state. */
const statusLabel = (status: string, t: Translator): string => {
  const key = statusLabelKey(status)
  return key === undefined ? status : t(key, status)
}

export function EventItem({ event, locale, t, stageLabel, attempt, final = false }: EventItemProps) {
  const label = t(`audit.eventTypes.${event.eventType}`, event.eventType)
  const tone = NODE_TONES[event.eventType] ?? 'neutral'

  return (
    <li className='relative flex flex-col pb-space-md pl-10'>
      {/* The connector: a hairline from this node to the next one. The last
          event has none — the trail ends where the operation ended. */}
      {final ? null : (
        <span
          aria-hidden='true'
          className='absolute left-3 top-7 -bottom-4 w-px bg-border-subtle'
        />
      )}

      <span
        aria-hidden='true'
        className={[
          'absolute left-0 top-1 flex size-6 items-center justify-center rounded-full border bg-surface-raised',
          NODE_TONE_CLASSES[tone],
        ].join(' ')}
      >
        <EventIcon eventType={event.eventType} className='size-3.5' />
      </span>

      <div
        className={[
          'flex flex-col gap-space-sm rounded-lg border bg-surface-raised p-space-md',
          final ? 'border-secondary/40' : 'border-border-subtle',
        ].join(' ')}
      >
        <div className='flex flex-wrap items-center gap-space-sm'>
          {stageLabel !== undefined ? (
            <span className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-muted'>
              {stageLabel}
            </span>
          ) : null}
          <span className='inline-flex w-fit items-center rounded-sm border border-border-subtle bg-surface-base px-space-sm py-space-xs font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
            {label}
          </span>
          <span className='font-mono text-body-sm text-text-muted'>
            {`#EVT-${String(event.eventId).padStart(2, '0')}`}
          </span>
          {attempt !== undefined ? (
            <span className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-muted'>
              {`· ${fillTemplate(t('audit.attempt'), '{{number}}', attempt)}`}
            </span>
          ) : null}
          <time
            dateTime={event.createdAt}
            className='ml-auto font-mono text-body-sm text-text-secondary'
          >
            {formatDateTime(event.createdAt, locale)}
          </time>
        </div>

        <p className='text-body-md text-text-primary'>{event.details}</p>

        <p className='font-mono text-body-sm text-text-secondary'>
          {t('audit.previousStatus')}:{' '}
          {event.previousStatus === null
            ? t('audit.noPreviousStatus')
            : statusLabel(event.previousStatus, t)}
          {' · '}
          {t('audit.newStatus')}: {statusLabel(event.newStatus, t)}
        </p>

        {/* The answer of the Central, when there is one to show: the row is
            self-sufficient closed, and the detail opens for the reader who
            wants the whole payload. */}
        {event.rawPayload !== null ? (
          <details className='flex flex-col gap-space-xs'>
            <summary className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
              {t('audit.rawPayload')}
            </summary>
            <pre className='overflow-x-auto rounded border border-border-subtle p-space-sm font-mono text-body-sm text-text-secondary'>
              {JSON.stringify(event.rawPayload, null, 2)}
            </pre>
          </details>
        ) : null}
      </div>
    </li>
  )
}