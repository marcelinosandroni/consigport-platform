'use client'

import { Suspense } from 'react'
import { ReceivingAccountForm } from './receiving-account-form'

/**
 * Wrapper cliente para ReceivingAccountForm.
 *
 * O ReceivingAccountForm é um componente cliente ('use client') e não pode
 * ser serializado pelo RSC no servidor. Este wrapper envolve o componente
 * em um Suspense para que o servidor renderize apenas o fallback e o cliente
 * hidrate o form de conta de recebimento.
 */
export function ReceivingAccountFormWrapper(props: {
  beneficiaryId: string
  agreementId: string
  installmentIds: readonly string[]
}) {
  return (
    <Suspense fallback={
      <div className='flex flex-col gap-space-sm p-space-md'>
        <p className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
          Carregando formulário de conta…
        </p>
      </div>
    }>
      <ReceivingAccountForm
        beneficiaryId={props.beneficiaryId}
        agreementId={props.agreementId}
        installmentIds={props.installmentIds}
      />
    </Suspense>
  )
}
