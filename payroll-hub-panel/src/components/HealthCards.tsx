
interface HealthCardProps {
  name: string
  status: 'UP' | 'DEGRADED' | 'DOWN'
  detail: string
}

function statusChip(status: HealthCardProps['status']) {
  switch (status) {
    case 'UP':
      return (
        'bg-[var(--color-secondary)]/10 border border-[var(--color-secondary)]/50 ' +
        'text-[var(--color-secondary)]'
      )
    case 'DEGRADED':
      return (
        'bg-[var(--color-primary)]/10 border border-[var(--color-primary)]/50 ' +
        'text-[var(--color-primary)]'
      )
    default:
      return (
        'bg-[var(--color-error)]/10 border border-[var(--color-error)]/50 ' +
        'text-[var(--color-error)]'
      )
  }
}

function HealthCard({ name, status, detail }: HealthCardProps) {
  return (
    <article className="flex flex-col gap-space-sm rounded-lg border border-border-subtle bg-surface-raised p-space-md">
      <div className="flex items-center justify-between">
        <span className="text-label-mono uppercase">{name}</span>
        <span
          className={
            'text-label-mono border rounded-full border border-border-prominent px-space-xs py-[1px] ' +
            statusChip(status)
          }
        >
          {status}
        </span>
      </div>
      <p className="text-body-sm text-text-muted">{detail}</p>
    </article>
  )
}

interface HealthCardsProps {
  mockApi: HealthCardProps
  frontend: HealthCardProps
  latency: HealthCardProps
}

export default function HealthCards({ mockApi, frontend, latency }: HealthCardsProps) {
  return (
    <section className="grid grid-cols-1 gap-space-md lg:grid-cols-3">
      <HealthCard {...mockApi} />
      <HealthCard {...frontend} />
      <HealthCard {...latency} />
    </section>
  )
}
