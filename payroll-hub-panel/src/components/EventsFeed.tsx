import { t } from '../i18n.ts'

interface PanelEvent {
  timestamp: string
  type: string
  actor: string
  detail: string
}

interface EventsFeedProps {
  events: PanelEvent[]
}

function actorChip(actor: string) {
  switch (actor) {
    case 'panel':
      return 'bg-[var(--color-secondary)]/10 text-[var(--color-secondary)]'
    case 'test':
      return 'bg-[var(--color-tertiary)]/10 text-[var(--color-tertiary)]'
    default:
      return 'bg-[var(--color-text-muted)]/10 text-[var(--color-text-muted)]'
  }
}

export default function EventsFeed({ events }: EventsFeedProps) {
  const rows = events.slice(0, 25)
  return (
    <section className="rounded-lg border border-border-subtle bg-surface-raised p-space-md">
      <div className="flex items-center justify-between mb-space-sm">
        <h2 className="text-label-mono uppercase">{t('eventsTitle')}</h2>
        <span className="font-mono text-label-mono text-text-muted">
          {rows.length} de {events.length} exibidos
        </span>
      </div>
      {rows.length === 0 ? (
        <p className="text-body-sm text-text-muted">{t('eventsEmpty')}</p>
      ) : (
        <div className="overflow-auto border border-border-subtle rounded-md">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr>
                <th
                  className="font-mono text-label-mono uppercase text-text-muted pb-space-sm text-text-muted w-[140px]"
                >
                  {t('colTimestamp')}
                </th>
                <th className="font-mono text-label-mono uppercase pb-space-sm pl-space-sm text-text-muted">
                  {t('colType')}
                </th>
                <th className="font-mono text-label-mono uppercase pb-space-sm pl-space-sm text-text-muted w-[48px]">
                  {t('colActor')}
                </th>
                <th className="font-mono text-label-mono uppercase pb-space-sm pl-space-sm text-text-muted">
                  {t('colDetail')}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((event) => {
                const instant = new Date(event.timestamp).toLocaleString(
                  'pt-BR',
                  { hour12: false },
                )
                return (
                  <tr key={event.timestamp + event.type}>
                    <td className="font-mono text-body-sm text-text-secondary pb-space-sm border-b border-border-subtle last:border-0">
                      {instant}
                    </td>
                    <td className="font-mono text-body-sm text-text-primary pl-space-sm pb-space-sm border-b border-border-subtle last:border-0">
                      {event.type}
                    </td>
                    <td className="font-mono text-body-sm pl-space-sm pb-space-sm border-b border-border-subtle last:border-0">
                      <span
                        className={`text-[10px] rounded-full border border-border-prominent px-space-xs py-[1px] ${actorChip(event.actor)}`}
                      >
                        {event.actor}
                      </span>
                    </td>
                    <td className="font-mono text-body-sm text-text-secondary pl-space-sm pb-space-sm border-b border-border-subtle last:border-0">
                      {event.detail}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
