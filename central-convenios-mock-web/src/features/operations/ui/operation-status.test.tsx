import { act, render, screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { OperationStatus } from './operation-status.tsx'
import { QueryProvider } from '../../../shared/api/query-provider.tsx'
import { I18nProvider } from '../../../shared/i18n/provider.tsx'
import { server } from '../../../test/mocks/server.ts'

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

const URL_OPERATION = 'http://localhost:8080/api/v1/portability-operations/:operationId'

/** The real timer, captured before the fake one takes the place of it. */
const realSetTimeout = globalThis.setTimeout

const detail = (status: string, extra: Record<string, unknown> = {}) => ({
  operationId: 'OP-1',
  protocol: 'PRT-20261128-0001',
  beneficiaryId: 'BEN-001',
  agreementId: 'AGR-001',
  status,
  totalAmount: 750,
  installments: [
    { installmentId: 'PAR-001', agreementId: 'AGR-001', amount: 450, discountDate: '2026-12-05' },
    { installmentId: 'PAR-002', agreementId: 'AGR-001', amount: 300, discountDate: '2027-01-05' },
  ],
  assigneeCreditor: 'ConsigPort',
  receivingAccount: { bank: '001', branch: '1234', account: '56789-0' },
  rejectionReason: null,
  retryCount: 0,
  accountUpdatedAt: null,
  createdAt: '2026-11-28T10:00:05Z',
  updatedAt: '2026-11-28T10:00:05Z',
  ...extra,
})

const renderPanel = () =>
  render(
    <I18nProvider>
      <QueryProvider>
        <OperationStatus operationId='OP-1' />
      </QueryProvider>
    </I18nProvider>,
  )

/** Moves the clock of the test forward. */
const advance = async (milliseconds: number) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(milliseconds)
  })
}

/**
 * Lets the answer of the API arrive and React render it.
 *
 * The fake timers own the schedule of the polling; the network still speaks in
 * real time. A real tick delivers the answer, and a tick of the fake clock
 * flushes the render React scheduled with it.
 */
const settle = async () => {
  for (let tick = 0; tick < 5; tick += 1) {
    await act(async () => {
      await new Promise((resolve) => realSetTimeout(resolve, 0))
    })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1)
    })
  }
}

describe('OperationStatus', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('follows the operation until it ends and stops there', async () => {
    let calls = 0

    server.use(
      http.get(URL_OPERATION, () => {
        calls += 1
        return HttpResponse.json(detail(calls === 1 ? 'PENDING' : 'COMPLETED'))
      }),
    )

    renderPanel()
    await advance(0)
    await settle()

    expect(screen.getByText('Em andamento')).toBeInTheDocument()
    expect(screen.getByText('PRT-20261128-0001')).toBeInTheDocument()
    expect(screen.getByText(/R\$\s*750,00/)).toBeInTheDocument()
    expect(screen.getByText('2 parcelas')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver a trilha de auditoria' })).toHaveAttribute(
      'href',
      '/auditoria?operationId=OP-1',
    )
    expect(calls).toBe(1)

    await advance(2000)
    await settle()

    expect(screen.getByText('Concluída')).toBeInTheDocument()
    expect(screen.getByText('Operação encerrada.')).toBeInTheDocument()
    expect(calls).toBe(2)

    // The operation is terminal: there is nothing left to ask.
    await advance(30000)
    await settle()

    expect(calls).toBe(2)
  })

  it('shows the reason of a rejection and stops polling', async () => {
    let calls = 0

    server.use(
      http.get(URL_OPERATION, () => {
        calls += 1
        return HttpResponse.json(detail('REJECTED', { rejectionReason: 'MARGIN_INSUFFICIENT' }))
      }),
    )

    renderPanel()
    await advance(0)
    await settle()

    expect(screen.getByText('Rejeitada')).toBeInTheDocument()
    expect(screen.getByText('MARGIN_INSUFFICIENT')).toBeInTheDocument()

    await advance(30000)
    await settle()

    expect(calls).toBe(1)
  })

  it('waits for the instant the server declares before asking again', async () => {
    let calls = 0

    server.use(
      http.get(URL_OPERATION, () => {
        calls += 1
        return HttpResponse.json(
          detail('PENDING', { nextPollAt: new Date(Date.now() + 10000).toISOString() }),
        )
      }),
    )

    renderPanel()
    await advance(0)
    await settle()

    expect(calls).toBe(1)

    // Two seconds are not enough: the server asked for ten.
    await advance(2000)
    await settle()

    expect(calls).toBe(1)
    expect(screen.getByText('Em andamento')).toBeInTheDocument()

    await advance(8000)
    await settle()

    expect(calls).toBe(2)
  })

  it('asks the API in the language of the reader', async () => {
    let acceptLanguage: string | null = null

    server.events.on('request:start', ({ request }) => {
      if (request.method === 'GET') {
        acceptLanguage = request.headers.get('accept-language')
      }
    })

    renderPanel()
    await advance(0)
    await settle()

    expect(acceptLanguage).toBe('pt-BR')
  })

  it('announces the state of the operation and not the heartbeat', async () => {
    server.use(http.get(URL_OPERATION, () => HttpResponse.json(detail('PENDING'))))

    renderPanel()
    await advance(0)
    await settle()

    // The state lives in the live region: when it changes, the screen reader
    // hears it.
    const state = screen.getByText('Em andamento').closest('[aria-live]')
    expect(state).not.toBeNull()
    expect(state).toHaveAttribute('aria-live', 'polite')

    // The heartbeat changes every two seconds: it stays silent.
    const heartbeat = screen.getByText(/A Central está confirmando a operação/)
    expect(heartbeat.closest('[aria-live]')).toBeNull()
  })

  it('shows the skeleton while the operation has not arrived', async () => {
    server.use(http.get(URL_OPERATION, () => HttpResponse.json(detail('PENDING'))))

    renderPanel()

    // The load has a shape of its own, and the state is said once.
    expect(screen.getByText('Carregando os detalhes…')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Carregando os detalhes…')
    expect(document.querySelector('[aria-busy="true"]')).not.toBeNull()

    await advance(0)
    await settle()

    // The answer takes the place of the skeleton.
    expect(screen.queryByText('Carregando os detalhes…')).not.toBeInTheDocument()
    expect(screen.getByText('Em andamento')).toBeInTheDocument()
  })

  it('says what happens now and when the next check comes', async () => {
    server.use(http.get(URL_OPERATION, () => HttpResponse.json(detail('PENDING'))))

    renderPanel()
    await advance(0)
    await settle()

    // The sentence names the moment of the operation and the countdown.
    const now = screen.getByText(/A Central está confirmando a operação; próxima verificação em \d+ s/)
    expect(now).toBeInTheDocument()
    expect(now.closest('[aria-live]')).toBeNull()
  })

  it('counts down to the instant the server declares', async () => {
    server.use(
      http.get(URL_OPERATION, () =>
        HttpResponse.json(detail('PENDING', { nextPollAt: new Date(Date.now() + 10000).toISOString() })),
      ),
    )

    renderPanel()
    await advance(0)
    await settle()

    // Ten seconds is what the server asked for: that is what the screen says.
    expect(screen.getByText(/próxima verificação em 10 s/)).toBeInTheDocument()
  })

  it('marks the concluded steps and names the current one', async () => {
    server.use(http.get(URL_OPERATION, () => HttpResponse.json(detail('PENDING'))))

    renderPanel()
    await advance(0)
    await settle()

    const steps = screen.getByRole('list', { name: 'Etapas da portabilidade' })
    expect(within(steps).getByText('Acompanhar')).toBeInTheDocument()
    expect(within(steps).getByText('Atual')).toBeInTheDocument()
    expect(within(steps).getByText('Autorizar')).toBeInTheDocument()
    // The concluded steps carry a check, not a second announcement of the state.
    expect(within(steps).queryByText('Concluída')).not.toBeInTheDocument()
  })

  it('shows the result and the next step when the operation ends', async () => {
    server.use(http.get(URL_OPERATION, () => HttpResponse.json(detail('COMPLETED'))))

    renderPanel()
    await advance(0)
    await settle()

    expect(screen.getByText('Resultado')).toBeInTheDocument()
    expect(screen.getByText('A operação foi concluída com sucesso.')).toBeInTheDocument()
    expect(screen.getByText('Próximo passo')).toBeInTheDocument()
    expect(
      screen.getByText('Guarde o protocolo para referência. Nenhuma ação é necessária.'),
    ).toBeInTheDocument()
    // The countdown is gone: there is nothing left to wait for.
    expect(screen.queryByText(/próxima verificação em/)).not.toBeInTheDocument()
  })

  it('says when the API cannot answer', async () => {
    server.use(
      http.get(URL_OPERATION, () =>
        HttpResponse.json(
          {
            code: 'INTERNAL_ERROR',
            message: 'Falha interna.',
            locale: 'pt-BR',
            timestamp: '2026-11-28T10:00:05Z',
            path: '/api/v1/portability-operations/OP-1',
            details: [],
          },
          { status: 500 },
        ),
      ),
    )

    renderPanel()
    await advance(0)
    await settle()

    // The first failure is retried once; the second closes the question.
    await advance(2000)
    await settle()

    expect(screen.getByText('A operação não pôde ser consultada.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument()
  })
})
