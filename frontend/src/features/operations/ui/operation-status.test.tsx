import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { OperationStatus } from './operation-status.tsx'
import { QueryProvider } from '../../../shared/api/query-provider.tsx'
import { I18nProvider } from '../../../shared/i18n/provider.tsx'
import { server } from '../../../test/mocks/server.ts'

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

const URL_OPERATION = 'http://localhost:8080/api/v1/portability-operations/:operationId'

/** The real timer, captured before the fake one takes the place of it. */
const realSetTimeout = globalThis.setTimeout

type DetailStatus =
  | 'CREATED'
  | 'PENDING'
  | 'CONFIRMED'
  | 'COMPLETED'
  | 'REJECTED'
  | 'INTEGRATION_ERROR'

const detail = (status: DetailStatus, extra: Record<string, unknown> = {}) => ({
  operationId: 'OP-1',
  protocol: 'PRT-20261128-0001',
  beneficiaryId: 'BEN-001',
  agreementId: 'AGR-001',
  status,
  totalAmount: 750,
  installments: [
    { installmentId: 'PAR-001', agreementId: 'AGR-001', amount: 450, discountDate: '2026-12-05', status: 'OPEN' },
    { installmentId: 'PAR-002', agreementId: 'AGR-001', amount: 300, discountDate: '2027-01-05', status: 'OPEN' },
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

  it('shows the countdown of "now" when the declared instant has already passed', async () => {
    server.use(
      http.get(URL_OPERATION, () =>
        HttpResponse.json(detail('PENDING', { nextPollAt: new Date(Date.now() - 5000).toISOString() })),
      ),
    )

    renderPanel()
    await advance(0)
    await settle()

    // The server declared an instant that already passed: the check is now.
    expect(screen.getByText(/próxima verificação em instantes/)).toBeInTheDocument()
  })

  it('names the operation by its id when the protocol has not arrived yet', async () => {
    server.use(http.get(URL_OPERATION, () => HttpResponse.json(detail('PENDING', { protocol: null }))))

    renderPanel()
    await advance(0)
    await settle()

    expect(screen.getByText('OP-1')).toBeInTheDocument()
    expect(screen.queryByText('PRT-20261128-0001')).not.toBeInTheDocument()
  })

  it('says when the receiving account was updated', async () => {
    server.use(
      http.get(URL_OPERATION, () =>
        HttpResponse.json(
          detail('COMPLETED', { accountUpdatedAt: '2026-11-28T11:00:00Z' }),
        ),
      ),
    )

    renderPanel()
    await advance(0)
    await settle()

    expect(screen.getByText(/Conta atualizada em/)).toBeInTheDocument()
  })

  it('keeps polling a resumable integration error and says what it means', async () => {
    server.use(http.get(URL_OPERATION, () => HttpResponse.json(detail('INTEGRATION_ERROR'))))

    renderPanel()
    await advance(0)
    await settle()

    expect(screen.getByText('Falha de integração')).toBeInTheDocument()
    // The heartbeat names the resumable error: the platform retries the
    // integration by itself, so the polling keeps its rhythm.
    expect(
      screen.getByText(/A integração com a Central falhou e será retomada/),
    ).toBeInTheDocument()
  })

  it('asks the API again when the reader presses refresh', async () => {
    let calls = 0
    server.use(
      http.get(URL_OPERATION, () => {
        calls += 1
        return HttpResponse.json(detail('PENDING'))
      }),
    )

    renderPanel()
    await advance(0)
    await settle()
    const before = calls

    fireEvent.click(screen.getByRole('button', { name: 'Atualizar agora' }))
    await advance(0)
    await settle()

    expect(calls).toBeGreaterThan(before)
  })

  it('names the failure of the read beside the state the server had sent', async () => {
    const initial = detail('PENDING')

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

    render(
      <I18nProvider>
        <QueryProvider>
          <OperationStatus operationId='OP-1' initialOperation={initial} />
        </QueryProvider>
      </I18nProvider>,
    )
    await advance(0)
    await settle()
    // The refresh and its one retry both fail inside the window of the
    // fake clock.
    await advance(2000)
    await settle()
    await advance(2000)
    await settle()
    await advance(2000)
    await settle()

    // The last state the server sent stays on the screen; the failure of
    // the refresh is named beside it, not instead of it.
    expect(screen.getByText('Em andamento')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Algo quebrou do nosso lado. Tente de novo.',
    )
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
