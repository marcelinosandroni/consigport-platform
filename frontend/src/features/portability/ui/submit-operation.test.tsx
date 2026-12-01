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