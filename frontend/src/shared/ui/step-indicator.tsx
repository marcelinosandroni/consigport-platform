/**
 * O indicador de etapas da jornada.
 *
 * A jornada do titular é linear — buscar, autorizar, escolher parcelas, enviar
 * e acompanhar — mas o sistema não pode fingir que ela é um menu: um stepper
 * persistente diz onde a pessoa está e o que falta, sem oferecer atalho para
 * uma etapa que ainda não existe.
 *
 * O componente é burro de propósito: recebe os rótulos já traduzidos e o
 * índice da etapa atual (1-based). Quem escreve os rótulos é o catálogo de
 * mensagens; quem decide a etapa atual é a página.
 */

export type StepIndicatorProps = {
  /** Os rótulos das etapas, na ordem da jornada. */
  readonly steps: readonly string[]
  /** A etapa atual, começando em 1. Fora da faixa: nenhuma é destacada. */
  readonly current: number
  /** O nome acessível da lista de etapas. */
  readonly ariaLabel: string
  readonly className?: string
}

const stateOf = (index: number, current: number): 'done' | 'current' | 'todo' => {
  const position = index + 1
  if (position < current) {
    return 'done'
  }
  return position === current ? 'current' : 'todo'
}

export function StepIndicator({ steps, current, ariaLabel, className }: StepIndicatorProps) {
  return (
    <nav aria-label={ariaLabel} className={['w-full min-w-0', className].filter(Boolean).join(' ')}>
      <ol className='flex w-full min-w-0 items-center gap-space-md overflow-x-auto whitespace-nowrap pb-1'>
        {steps.map((label, index) => {
          const state = stateOf(index, current)

          return (
            <li key={label} data-state={state} className='relative flex shrink-0 items-center gap-space-sm'>
              {index > 0 ? <span aria-hidden='true' className='h-px w-6 shrink-0 bg-border-subtle' /> : null}
              <span
                aria-hidden='true'
                className={[
                  'grid size-6 shrink-0 place-items-center rounded-full border font-mono text-[10px] tabular-nums',
                  state === 'current'
                    ? 'border-primary bg-primary text-on-primary'
                    : state === 'done'
                      ? 'border-secondary text-secondary'
                      : 'border-border-prominent text-text-muted',
                ].join(' ')}
              >
                {index + 1}
              </span>
              <span
                className={[
                  'font-mono text-label-mono uppercase tracking-[0.06em]',
                  state === 'current'
                    ? 'text-text-primary'
                    : state === 'done'
                      ? 'text-text-secondary'
                      : 'text-text-muted',
                ].join(' ')}
              >
                {label}
                {state === 'current' ? <span className='sr-only'> (etapa atual)</span> : null}
              </span>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
