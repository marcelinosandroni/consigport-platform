import type { ReactNode } from 'react'

/**
 * Card estático: um rótulo técnico, um número dominante, um subtexto com
 * unidade, janela e ressalva que torna o número honesto. Um número nu não é
 * um card estático (§5 da especificação de design).
 */
interface KpiCardProps {
  label: string
  value: string | ReactNode
  sub: string
  status?: 'up' | 'degraded' | 'down' | null
}

export function KpiCard({ label, value, sub, status }: KpiCardProps) {
  const dot =
    status === 'up'
      ? 'bg-[var(--color-secondary)]'
      : status === 'degraded'
      ? 'bg-[var(--color-primary)]'
      : status === 'down'
      ? 'bg-[var(--color-error)]'
      : 'bg-[var(--color-text-muted)]'

  return (
    <article
      className={
        'flex flex-col gap-space-sm rounded-lg border border-border-subtle ' +
        'bg-surface-raised p-space-md'
      }
    >
      <div className="flex items-center gap-space-sm">
        <span className="text-label-mono uppercase">{label}</span>
        {status != null && (
          <span
            aria-hidden="true"
            className={`h-2 w-2 rounded-full border border-border-prominent ${dot}`}
          />
        )}
      </div>
      <p className="font-mono text-metric-stat tracking-tight text-text-primary">
        {value}
      </p>
      <p className="text-body-sm text-text-muted">{sub}</p>
    </article>
  )
}
