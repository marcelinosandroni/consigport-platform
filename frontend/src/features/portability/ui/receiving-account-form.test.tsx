import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { ReceivingAccountForm } from './receiving-account-form.tsx'
import { I18nProvider } from '../../../shared/i18n/provider.tsx'
import { unqueueSubmission } from '../../../shared/api/queue-store.ts'
import { server } from '../../../test/mocks/server.ts'

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => globalThis.localStorage.clear())
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

const renderForm = (installmentIds: readonly string[] = ['PAR-001', 'PAR-002']) =>
  render(
    <I18nProvider>
      <ReceivingAccountForm
        beneficiaryId='BEN-001'
        agreementId='AGR-001'
        installmentIds={installmentIds}
      />
    </I18nProvider>,
  )

const fillAccount = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.type(screen.getByLabelText('Banco'), '001')
  await user.type(screen.getByLabelText('Agência'), '1234')
  await user.type(screen.getByLabelText('Conta'), '56789-0')
}

/**
 * A submission from an earlier visit: the queue is persisted, so the form
 * opens with the very fields the reader filled — the wake replays the
 * same attempt, not an empty one.
 */
describe('a submission from an earlier visit', () => {
  it('comes back to the form so the wake can replay the very attempt', () => {
    globalThis.localStorage.setItem(
      'consigport.queue.v1',
      JSON.stringify([
        {
          key: '11111111-1111-4111-8111-111111111111',
          queuedAt: '2026-11-28T10:00:00Z',
          beneficiaryId: 'BEN-001',
          agreementId: 'AGR-001',
          installmentIds: ['PAR-001', 'PAR-002'],
          assigneeCreditor: 'Banco da Espera',
          receivingAccount: { bank: '340', branch: '4321', account: '11111-1' },
          locale: 'pt-BR',
        },
      ]),
    )

    renderForm()

    // The fields the reader filled in the earlier visit are still there.
    expect(screen.getByLabelText('Credor')).toHaveValue('Banco da Espera')
    expect(screen.getByLabelText('Banco')).toHaveValue('340')
    expect(screen.getByLabelText('Agência')).toHaveValue('4321')
    expect(screen.getByLabelText('Conta')).toHaveValue('11111-1')

    // The retry is over: the queue lets the entry go, and the next form
    // opens empty again.
    unqueueSubmission('11111111-1111-4111-8111-111111111111')
  })
})

describe('ReceivingAccountForm', () => {
  it('names every field of the receiving account', () => {
    renderForm()

    expect(screen.getByLabelText('Banco')).toBeRequired()
    expect(screen.getByLabelText('Agência')).toBeRequired()
    expect(screen.getByLabelText('Conta')).toBeRequired()
    expect(screen.getByLabelText('Credor')).toHaveValue('ConsigPort')
  })

  it('creates the operation and shows the protocol', async () => {
    const user = userEvent.setup()
    renderForm()

    await fillAccount(user)
    await fireEvent.submit((screen.getByLabelText('Banco').closest('form') as HTMLFormElement))

    await waitFor(() => {
      expect(screen.getByText('PRT-20261128-0001')).toBeInTheDocument()
    })
    expect(screen.getByText(/R\$\s*750,00/)).toBeInTheDocument()
  })

  it('names the attempt with a key and keeps it for the same content', async () => {
    const keys: (string | null)[] = []

    server.events.on('request:start', ({ request }) => {
      if (request.method === 'POST') {
        keys.push(request.headers.get('idempotency-key'))
      }
    })

    const user = userEvent.setup()
    renderForm()

    await fillAccount(user)
    await fireEvent.submit((screen.getByLabelText('Banco').closest('form') as HTMLFormElement))
    await waitFor(() => expect(screen.getByText('PRT-20261128-0001')).toBeInTheDocument())

    await fireEvent.submit((screen.getByLabelText('Banco').closest('form') as HTMLFormElement))
    await waitFor(() => expect(keys.length).toBe(2))

    expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/i)
    expect(keys[1]).toBe(keys[0])
  })

  it('names another attempt when the content changes', async () => {
    const keys: (string | null)[] = []

    server.events.on('request:start', ({ request }) => {
      if (request.method === 'POST') {
        keys.push(request.headers.get('idempotency-key'))
      }
    })

    const user = userEvent.setup()
    renderForm()

    await fillAccount(user)
    await fireEvent.submit((screen.getByLabelText('Banco').closest('form') as HTMLFormElement))
    await waitFor(() => expect(keys.length).toBe(1))

    await user.type(screen.getByLabelText('Conta'), '9')
    await fireEvent.submit((screen.getByLabelText('Banco').closest('form') as HTMLFormElement))
    await waitFor(() => expect(keys.length).toBe(2))

    expect(keys[1]).not.toBe(keys[0])
  })

  it('shows the conflict with the message of the server', async () => {
    server.use(
      http.post('http://localhost:8080/api/v1/portability-operations', () =>
        HttpResponse.json(
          {
            code: 'IDEMPOTENCY_CONFLICT',
            message: 'A chave de idempotência já foi usada com outro conteúdo.',
            locale: 'pt-BR',
            timestamp: '2026-11-28T10:00:06Z',
            path: '/api/v1/portability-operations',
            details: [],
          },
          { status: 409 },
        ),
      ),
    )

    const user = userEvent.setup()
    renderForm()

    await fillAccount(user)
    await fireEvent.submit((screen.getByLabelText('Banco').closest('form') as HTMLFormElement))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Esta operação já foi enviada com outro conteúdo.',
      )
    })
    expect(
      screen.getByText('A chave de idempotência já foi usada com outro conteúdo.'),
    ).toBeInTheDocument()
  })

  it('shows the ineligible installment with the message of the server', async () => {
    server.use(
      http.post('http://localhost:8080/api/v1/portability-operations', () =>
        HttpResponse.json(
          {
            code: 'INSTALLMENT_NOT_ELIGIBLE',
            message: 'A parcela PAR-003 não está aberta.',
            locale: 'pt-BR',
            timestamp: '2026-11-28T10:00:06Z',
            path: '/api/v1/portability-operations',
            details: [{ field: 'installmentIds', message: 'PAR-003 está CLOSED' }],
          },
          { status: 422 },
        ),
      ),
    )

    const user = userEvent.setup()
    renderForm()

    await fillAccount(user)
    await fireEvent.submit((screen.getByLabelText('Banco').closest('form') as HTMLFormElement))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Uma das parcelas não é elegível.')
    })
    expect(screen.getByText('A parcela PAR-003 não está aberta.')).toBeInTheDocument()
  })

  it('names the field of the refusal: the selection, with the ineligible one marked', async () => {
    server.use(
      http.post('http://localhost:8080/api/v1/portability-operations', () =>
        HttpResponse.json(
          {
            code: 'INSTALLMENT_NOT_ELIGIBLE',
            message: 'A parcela PAR-003 não está aberta.',
            locale: 'pt-BR',
            timestamp: '2026-11-28T10:00:06Z',
            path: '/api/v1/portability-operations',
            details: [{ field: 'installmentIds', message: 'PAR-003 está CLOSED' }],
          },
          { status: 422 },
        ),
      ),
    )

    const user = userEvent.setup()
    renderForm(['PAR-001', 'PAR-003'])

    await fillAccount(user)
    await fireEvent.submit((screen.getByLabelText('Banco').closest('form') as HTMLFormElement))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Uma das parcelas não é elegível.')
    })

    // The refusal points at the field: the selection is repeated with the
    // installment the Central refused marked, and the way back is offered.
    const marked = screen.getByText('PAR-003').closest('li')
    expect(marked).toHaveTextContent('Não elegível')
    expect(screen.getByText('PAR-001').closest('li')).not.toHaveTextContent('Não elegível')
    expect(screen.getByRole('link', { name: 'Escolher outras parcelas' })).toHaveAttribute(
      'href',
      '/agenda?beneficiaryId=BEN-001',
    )
  })

  it('opens the existing operation when the attempt was already sent', async () => {
    server.use(
      http.post('http://localhost:8080/api/v1/portability-operations', () =>
        HttpResponse.json(
          {
            code: 'IDEMPOTENCY_CONFLICT',
            message: 'A chave de idempotência já foi usada com outro conteúdo.',
            locale: 'pt-BR',
            timestamp: '2026-11-28T10:00:06Z',
            path: '/api/v1/portability-operations',
            details: [],
          },
          { status: 409 },
        ),
      ),
    )

    const user = userEvent.setup()
    renderForm()

    await fillAccount(user)
    await fireEvent.submit((screen.getByLabelText('Banco').closest('form') as HTMLFormElement))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Esta operação já foi enviada com outro conteúdo.',
      )
    })
    // The operation the attempt already created is one click away.
    expect(screen.getByRole('link', { name: 'Ver a operação' })).toHaveAttribute('href', '/operacoes')
  })

  it('offers the retry when the Central is asleep, and the retry is the same attempt', async () => {
    const keys: (string | null)[] = []
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'POST') {
        keys.push(request.headers.get('idempotency-key'))
      }
    })

    let attempts = 0
    server.use(
      http.post('http://localhost:8080/api/v1/portability-operations', () => {
        attempts += 1
        return attempts === 1
          ? HttpResponse.json(
              {
                code: 'CENTRAL_UNAVAILABLE',
                message: 'A Central de Convênios está indisponível.',
                locale: 'pt-BR',
                timestamp: '2026-11-28T10:00:06Z',
                path: '/api/v1/portability-operations',
                details: [],
              },
              { status: 503 },
            )
          : HttpResponse.json(
              {
                operationId: 'c1a2b3c4-d5e6-4f70-8a91-b2c3d4e5f601',
                protocol: 'PRT-20261128-0001',
                status: 'PENDING',
                totalAmount: 750,
                createdAt: '2026-11-28T10:00:05Z',
              },
              { status: 202 },
            )
      }),
    )

    const user = userEvent.setup()
    renderForm()

    await fillAccount(user)
    await fireEvent.submit((screen.getByLabelText('Banco').closest('form') as HTMLFormElement))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('A Central de Convênios está indisponível.')
    })
    // The screen says the wake out loud and tells the story of the queue.
    expect(
      screen.getByText('A Central está despertando. Tente de novo: a operação só é enviada quando a Central aceitar.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Se a Central ainda estiver dormindo, sua operação fica na fila e é reenviada uma única vez quando ela acordar.',
      ),
    ).toBeInTheDocument()

    // The retry submits the very form: the same content carries the same key,
    // so the retry is the same attempt and never a second operation.
    const retry = screen.getByRole('button', { name: 'Tentar de novo' })
    expect(retry).toHaveAttribute('type', 'submit')

    await user.click(retry)
    await waitFor(() => {
      expect(screen.getByText('PRT-20261128-0001')).toBeInTheDocument()
    })

    expect(attempts).toBe(2)
    expect(keys).toHaveLength(2)
    expect(keys[1]).toBe(keys[0])
  })

  it('says what the submission is before it leaves: the review and the idempotence', () => {
    renderForm()

    // The confirmation before the submission: the summary of the selection
    // is the page's (chips and total); here the reader hears the rule of the
    // synchronous submit and the one sentence of idempotence.
    expect(screen.getByRole('heading', { name: 'Confira antes de enviar' })).toBeInTheDocument()
    expect(
      screen.getByText('Confira os dados: após o envio, a Central leva alguns segundos para confirmar.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Reenviar não duplica: a chave de idempotência protege o envio.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Nenhuma alteração é gravada na folha antes da confirmação da CIP.'),
    ).toBeInTheDocument()
  })
})

describe('the account fields', () => {
  it('edits the creditor the submission goes to', async () => {
    const user = userEvent.setup()
    renderForm()

    const creditor = screen.getByLabelText('Credor') as HTMLInputElement
    expect(creditor).toHaveValue('ConsigPort')

    await user.clear(creditor)
    await user.type(creditor, 'Banco Novo')

    expect(creditor).toHaveValue('Banco Novo')
  })
})

/**
 * The queue of task 5.5.
 *
 * A submission attempted while the services are asleep is not lost: it
 * enters the persisted queue and is resent exactly once per wake, with
 * the same idempotency key. The API that refuses it gets the last word —
 * the message of the server comes back to the form.
 */
describe('the queue of the sleeping API', () => {
  /** An API that does not answer the first attempt and answers after. */
  const sleepingThen = (answer: () => Response) => {
    let attempts = 0
    server.use(
      http.post('http://localhost:8080/api/v1/portability-operations', () => {
        attempts += 1
        return attempts === 1 ? HttpResponse.error() : answer()
      }),
    )
  }

  const submit = async (user: ReturnType<typeof userEvent.setup>) => {
    await fillAccount(user)
    await fireEvent.submit((screen.getByLabelText('Banco').closest('form') as HTMLFormElement))
  }

  it('queues the submission the API could not answer', async () => {
    server.use(http.post('http://localhost:8080/api/v1/portability-operations', () => HttpResponse.error()))

    const user = userEvent.setup()
    renderForm()
    await submit(user)

    // The screen says the submission was saved, and the queue agrees.
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(
        'a operação será reenviada uma única vez quando os serviços acordarem',
      )
    })
    const queue = JSON.parse(globalThis.localStorage.getItem('consigport.queue.v1') ?? '[]') as unknown[]
    expect(queue).toHaveLength(1)
  })

  it('resends the queued submission exactly once when the API answers', async () => {
    sleepingThen(() =>
      HttpResponse.json(
        {
          operationId: 'c1a2b3c4-d5e6-4f70-8a91-b2c3d4e5f601',
          protocol: 'PRT-20261128-0001',
          status: 'PENDING',
          totalAmount: 750,
          createdAt: '2026-11-28T10:00:05Z',
        },
        { status: 202 },
      ),
    )

    const user = userEvent.setup()
    renderForm()
    await submit(user)

    // The retry is the same attempt: the protocol of the replay is on screen.
    await waitFor(() => {
      expect(screen.getByText('PRT-20261128-0001')).toBeInTheDocument()
    })
    // The queue retires the entry in the effect that follows the render of
    // the definitive answer: it is the next tick, not the same one.
    await waitFor(() => {
      expect(
        JSON.parse(globalThis.localStorage.getItem('consigport.queue.v1') ?? '[]'),
      ).toEqual([])
    })
  })

  it('brings the operation back to the form with the message of the server', async () => {
    sleepingThen(() =>
      HttpResponse.json(
        {
          code: 'INSTALLMENT_NOT_ELIGIBLE',
          message: 'A parcela PAR-003 não está aberta.',
          locale: 'pt-BR',
          timestamp: '2026-11-28T10:00:06Z',
          path: '/api/v1/portability-operations',
          details: [],
        },
        { status: 422 },
      ),
    )

    const user = userEvent.setup()
    renderForm()
    await submit(user)

    // The refusal is definitive: the queue retires the entry and the server
    // message arrives on the screen.
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Uma das parcelas não é elegível.')
    })
    expect(screen.getByText('A parcela PAR-003 não está aberta.')).toBeInTheDocument()
    expect(
      JSON.parse(globalThis.localStorage.getItem('consigport.queue.v1') ?? '[]'),
    ).toEqual([])

    // The fields the reader filled are still there: the form is back, not wiped.
    expect(screen.getByLabelText('Conta')).toHaveValue('56789-0')
  })
})
