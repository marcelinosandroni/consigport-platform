import type { SupportedLocale } from '../../../shared/i18n/locales.ts'
import type { Translator } from '../../../shared/i18n/server.ts'
import {
  eventStage,
  EventItem,
  fillTemplate,
  stageKey,
  type OperationEvent,
} from './event-item.tsx'

/**
 * The trail of the operation.
 *
 * The API already answers the events in chronological order; the timeline
 * sorts them anyway, by the instant and then by the sequential identifier, so
 * the order of the screen never depends on the order of the array.
 *
 * The trail reads as a story, not as a log: the events are grouped by the
 * stage they belong to — a stage name opens each group — the kind of each
 * event has its own icon on a hairline rail, and the answer of the Central
 * opens for the reader who wants it. The trail is append-only: there is no
 * action of editing or deleting, because the past is read, not rewritten.
 */

export type EventTimelineProps = {
  readonly events: readonly OperationEvent[]
  readonly locale: SupportedLocale
  readonly t: Translator
}

/** The whole trail, in the order it happened. */
function order(events: readonly OperationEvent[]): readonly OperationEvent[] {
  return [...events].sort((left, right) => {
    const byInstant = Date.parse(left.createdAt) - Date.parse(right.createdAt)
    return byInstant !== 0 ? byInstant : left.eventId - right.eventId
  })
}

/** How long the operation took, from the first event to the last one. */
const durationSeconds = (events: readonly OperationEvent[]): number => {
  const first = events[0]
  const last = events[events.length - 1]

  if (first === undefined || last === undefined) {
    return 0
  }

  const elapsed = (Date.parse(last.createdAt) - Date.parse(first.createdAt)) / 1000
  return Number.isNaN(elapsed) ? 0 : Math.max(0, Math.round(elapsed))
}

/** The number of each query of the Central, in the order they happened. */
function countAttempts(events: readonly OperationEvent[]): Map<number, number> {
  const attempts = new Map<number, number>()

  for (const event of events) {
    if (event.eventType === 'POLL_ATTEMPT') {
      attempts.set(event.eventId, attempts.size + 1)
    }
  }

  return attempts
}

export function EventTimeline({ events, locale, t }: EventTimelineProps) {
  const ordered = order(events)
  const attempts = countAttempts(ordered)
  const stages = ordered.map(eventStage)
  const duration = durationSeconds(ordered)
  const countKey = ordered.length === 1 ? 'audit.eventCount_one' : 'audit.eventCount_other'

  return (
    <div className='flex flex-col gap-space-md'>
      <div className='flex flex-wrap items-center justify-between gap-space-sm border-b border-border-subtle pb-space-sm'>
        <p className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
          {t('audit.sequence')}
        </p>
        <p className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-muted'>
          {fillTemplate(t(countKey), '{{count}}', ordered.length)}
          {duration > 0 ? ` · ${fillTemplate(t('audit.duration'), '{{seconds}}', duration)}` : ''}
        </p>
      </div>

      <ol className='flex flex-col'>
        {ordered.map((event, index) => {
          const stage = stages[index] ?? eventStage(event)
          // The name of the stage opens the group: an event that continues
          // the stage of the one above it already sits inside it.
          const continues = index > 0 && stages[index - 1] === stage

          return (
            <EventItem
              key={event.eventId}
              event={event}
              locale={locale}
              t={t}
              stageLabel={continues ? undefined : t(stageKey(stage))}
              attempt={attempts.get(event.eventId)}
              final={index === ordered.length - 1}
            />
          )
        })}
      </ol>
    </div>
  )
}