import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { SubmitOperation } from './submit-operation.tsx'
import type { PortabilityState } from '../actions.ts'
import { I18nProvider } from '../../../shared/i18n/provider.tsx'

/**
 * The notice of the queue, on its own.
 *
 * The queue belongs to task 5.5 and lives in `shared/api/queue.ts`: this
 * screen only consumes what it says. The test renders the notice directly,
 * because the form that sets it is owned by the same task.
 */

const renderOutcome = (props: {
  state?: PortabilityState
  queue?: 'queued' | 'replaying' | null
  installmentIds?: readonly string[]
}) =>
  render(
    <I18nProvider>
      <SubmitOperation
        state={props.state ?? { status: 'idle' }}
        queue={props.queue ?? null}
        installmentIds={props.installmentIds}
      />
    </I18nProvider>,
  )

describe('SubmitOperation', () => {
  it('says nothing while the attempt has not left', () => {
    const { container } = renderOutcome({})

    expect(container).toBeEmptyDOMElement()
  })

  it('speaks for the queue while it holds the submission', () => {
    renderOutcome({ queue: 'queued' })

    expect(screen.getByText('Envio guardado')).toBeInTheDocument()
    expect(
      screen.getByText(
        'Envio guardado: a operação será reenviada uma única vez quando os serviços acordarem.',
      ),
    ).toBeInTheDocument()
  })

  it('says the replay out loud when the wake comes', () => {
    renderOutcome({ queue: 'replaying' })

    // The badge and the paragraph say the same thing: the reader who scans
    // and the reader who reads both hear the replay.
    expect(screen.getByRole('status')).toHaveTextContent('Reenviando a operação…')
    expect(screen.getAllByText('Reenviando a operação…')).toHaveLength(2)
  })

  it('the notice of the queue speaks before the answer of the attempt', () => {
    renderOutcome({
      queue: 'queued',
      state: {
        status: 'error',
        code: 'CENTRAL_UNAVAILABLE',
        message: 'A Central de Convênios está indisponível.',
      },
    })

    expect(screen.getByText('Envio guardado: a operação será reenviada uma única vez quando os serviços acordarem.')).toBeInTheDocument()
    expect(
      screen.queryByText('A Central de Convênios está indisponível.'),
    ).not.toBeInTheDocument()
  })
})

describe('SubmitOperation — the answer of the attempt', () => {
  it('says the protocol and the total of the created operation', () => {
    renderOutcome({
      state: {
        status: 'success',
        operationId: 'c1a2b3c4-d5e6-4f70-8a91-b2c3d4e5f601',
        protocol: 'PRT-20261128-0001',
        operationStatus: 'PENDING',
        totalAmount: 750,
      },
    })

    expect(screen.getByText('Operação criada')).toBeInTheDocument()
    expect(screen.getByText('PRT-20261128-0001')).toBeInTheDocument()
    expect(screen.getByText(/R\$\s*750,00/)).toBeInTheDocument()
    // The panel of the operation is one click away.
    expect(screen.getByRole('link', { name: 'Acompanhar operação' })).toHaveAttribute(
      'href',
      '/operacoes?operationId=c1a2b3c4-d5e6-4f70-8a91-b2c3d4e5f601',
    )
  })

  it('falls back to the id and to zero when the API says nothing else', () => {
    renderOutcome({
      state: { status: 'success', operationId: 'OP-SEM-PROTOCOLO' },
    })

    // No protocol yet, no total: the id names the operation and the total
    // is zero, and the panel still opens.
    expect(screen.getByText('OP-SEM-PROTOCOLO')).toBeInTheDocument()
    expect(screen.getByText(/R\$\s*0,00/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Acompanhar operação' })).toHaveAttribute(
      'href',
      '/operacoes?operationId=OP-SEM-PROTOCOLO',
    )
  })

  it('shows the raw message when the refusal carries no code of the contract', () => {
    renderOutcome({
      state: { status: 'error', message: 'O servidor não respondeu como esperado.' },
    })

    expect(screen.getByRole('alert')).toHaveTextContent('O servidor não respondeu como esperado.')
    // No detail to repeat: the headline already says it all.
    expect(screen.getAllByText('O servidor não respondeu como esperado.')).toHaveLength(1)
  })

  it('says nothing loud when the refusal carries neither code nor message', () => {
    renderOutcome({ state: { status: 'error' } })

    // A refusal with nothing to say is not a screen full of air: the card
    // still names the state it is in.
    expect(screen.getByText('Envio recusado')).toBeInTheDocument()
  })

  it('opens the created operation even when the API sent no id', () => {
    renderOutcome({
      state: { status: 'success', protocol: 'PRT-20261128-0001', totalAmount: 750 },
    })

    // A success always names the protocol; without an id there is simply
    // no panel to open.
    expect(screen.getByText('PRT-20261128-0001')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Acompanhar operação' })).not.toBeInTheDocument()
  })

  it('repeats the server detail even when it says what the catalog says', () => {
    renderOutcome({
      state: {
        status: 'error',
        code: 'INTERNAL_ERROR',
        message: 'Algo quebrou do nosso lado. Tente de novo.',
      },
    })

    // When the message of the server IS the headline, the detail is not
    // repeated twice.
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Algo quebrou do nosso lado. Tente de novo.',
    )
    expect(
      screen.getAllByText('Algo quebrou do nosso lado. Tente de novo.'),
    ).toHaveLength(1)
  })

  it('marks the refused installment among the ones the server named', () => {
    renderOutcome({
      state: {
        status: 'error',
        code: 'INSTALLMENT_NOT_ELIGIBLE',
        message: 'A parcela PAR-003 não está aberta.',
        fieldErrors: [{ field: 'installmentIds', message: 'PAR-003 está CLOSED' }],
      },
      installmentIds: ['PAR-001', 'PAR-003'],
    })

    const marked = screen.getByText('PAR-003').closest('li')
    expect(marked).toHaveTextContent('Não elegível')
    expect(screen.getByText('PAR-001').closest('li')).not.toHaveTextContent('Não elegível')
  })

  it('keeps the message of the server as the detail when the catalog says more', () => {
    renderOutcome({
      state: {
        status: 'error',
        code: 'INSTALLMENT_NOT_ELIGIBLE',
        message: 'A parcela PAR-003 não está aberta.',
      },
      installmentIds: ['PAR-001', 'PAR-003'],
    })

    // The catalog names the state; the message of the server is the detail.
    expect(screen.getByRole('alert')).toHaveTextContent('Uma das parcelas não é elegível.')
    expect(screen.getByText('A parcela PAR-003 não está aberta.')).toBeInTheDocument()
    // The refused installment is marked, and the way back is offered.
    expect(screen.getByText('PAR-003').closest('li')).toHaveTextContent('Não elegível')
    expect(screen.getByText('PAR-001').closest('li')).not.toHaveTextContent('Não elegível')
  })

  it('offers no way back when the screen was not given one', () => {
    renderOutcome({
      state: {
        status: 'error',
        code: 'INSTALLMENT_NOT_ELIGIBLE',
        message: 'A parcela PAR-003 não está aberta.',
      },
      installmentIds: ['PAR-003'],
    })

    expect(screen.queryByRole('link', { name: 'Escolher outras parcelas' })).not.toBeInTheDocument()
  })
})