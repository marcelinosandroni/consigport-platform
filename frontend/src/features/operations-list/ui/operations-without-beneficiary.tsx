import { PageHeader } from '../../../shared/ui/page-header.tsx'
import { buttonClasses } from '../../../shared/ui/button.tsx'
import { Card } from '../../../shared/ui/card.tsx'
import type { Translator } from '../../../shared/i18n/server.ts'
/**
 * Sem beneficiário na sessão.
 *
 * A tela não mostra uma lista vazia por engano: pede para selecionar um
 * beneficiário primeiro, sem inventar operações que não existem (FR-12).
 */
export type OperationsWithoutBeneficiaryProps = {
  readonly t: Translator
}

export function OperationsWithoutBeneficiary({ t }: OperationsWithoutBeneficiaryProps) {
  return (
    <section className='flex flex-col gap-space-lg'>
      <PageHeader
        eyebrow={t('myOperations.eyebrow')}
        title={t('myOperations.title')}
      />
      <Card className='flex flex-col items-start gap-space-md p-space-lg max-w-[64ch]'>
        <p className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
          {t('myOperations.noBeneficiary')}
        </p>
        <a
          href='/'
          className={[buttonClasses({ variant: 'secondary' }), 'w-fit'].filter(Boolean).join(' ')}
        >
          {t('myOperations.empty.cta')}
        </a>
      </Card>
    </section>
  )
}
