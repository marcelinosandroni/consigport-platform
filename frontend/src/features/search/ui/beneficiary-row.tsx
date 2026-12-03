import type { components } from '../../../shared/api/schema.ts'

/** One row of the typeahead: name, code, masked CPF and the agreement. */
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
    'flex items-center gap-space-md rounded border px-space-sm py-space-sm',
    'cursor-pointer transition-colors duration-150',
    active
      ? 'bg-surface-container border-primary text-text-primary'
      : 'border-transparent text-text-secondary hover:bg-surface-container hover:border-border-prominent',
    'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-border-prominent',
  ].join(' ')

  return (
    <li
      role='option'
      aria-selected={active}
      aria-label={`${beneficiary.name} (${beneficiary.beneficiaryId})`}
      className={classes}
      onClick={() => onSelect(beneficiary.beneficiaryId)}
    >
      <div className='flex flex-col gap-space-xs'>
        <span className='font-mono text-text-primary'>{beneficiary.name}</span>
        <span className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-muted'>
          {beneficiary.beneficiaryId}
        </span>
      </div>
      <span className='font-mono text-text-muted'>{beneficiary.cpfMasked}</span>
      <span className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-muted'>
        {beneficiary.agreementId}
      </span>
    </li>
  )
}
