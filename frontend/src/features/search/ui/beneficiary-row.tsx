import type { components } from '../../../shared/api/schema.ts'
import { Badge } from '../../../shared/ui/badge.tsx'

/**
 * Uma linha do typeahead.
 *
 * A hierarquia é a da leitura: o nome primeiro (em sans, no tamanho do corpo),
 * o código e o CPF mascarado em mono embaixo, e o convênio como chip à
 * direita. O CPF nunca aparece bruto — o mascarado é o que a linha pode
 * mostrar.
 */

const initialsOf = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')

export function BeneficiaryRow({
  beneficiary,
  active,
  onSelect,
}: {
  readonly beneficiary: components['schemas']['BeneficiarySummary']
  readonly active: boolean
  readonly onSelect: (code: string) => void
}) {
  const classes = [
    'flex items-center gap-space-md border px-space-md py-space-sm',
    'cursor-pointer transition-colors duration-150',
    active
      ? 'border-primary bg-primary/5 text-text-primary'
      : 'border-transparent text-text-secondary hover:border-border-prominent hover:bg-surface-container',
    'focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
  ].join(' ')

  return (
    <li
      role='option'
      aria-selected={active}
      aria-label={`${beneficiary.name} (${beneficiary.beneficiaryId})`}
      className={classes}
      onClick={() => onSelect(beneficiary.beneficiaryId)}
    >
      <span
        aria-hidden='true'
        className='grid size-9 shrink-0 place-items-center rounded-full border border-border-subtle bg-surface-raised font-mono text-[11px] uppercase tracking-[0.06em] text-text-secondary'
      >
        {initialsOf(beneficiary.name)}
      </span>

      <span className='flex min-w-0 flex-col gap-0.5'>
        <span className='truncate text-body-md text-text-primary'>{beneficiary.name}</span>
        <span className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-muted'>
          {beneficiary.beneficiaryId} · CPF {beneficiary.cpfMasked}
        </span>
      </span>

      <span className='ml-auto flex shrink-0 items-center gap-space-sm'>
        <Badge>{beneficiary.agreementId}</Badge>
        {/* A linha é a porta da jornada: a seta diz isso sem depender do hover. */}
        <span aria-hidden='true' className='text-text-muted'>
          →
        </span>
      </span>
    </li>
  )
}
