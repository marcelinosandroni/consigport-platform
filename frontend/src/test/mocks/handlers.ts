import { http, HttpResponse } from 'msw'

import { resolveApiBaseUrl } from '../../shared/api/client.ts'

/**
 * The root of the fake API: the tests never reach a real server.
 *
 * Must resolve to the SAME base the client uses (resolveApiBaseUrl reads
 * VITE_API_BASE_URL). Hardcoding localhost:8080 made every request miss the
 * handlers when the baked URL was the dev domain (consigport-api.dev...).
 */
export const API_BASE_URL = resolveApiBaseUrl()

const errorResponse = (
  status: number,
  code: string,
  path: string,
  message: string,
  details: { field: string; message: string }[] = [],
) =>
  HttpResponse.json(
    {
      code,
      message,
      locale: 'pt-BR',
      timestamp: '2026-11-28T10:00:00Z',
      path,
      details,
    },
    { status },
  )

const notFound = (code: string, path: string, message: string) =>
  errorResponse(404, code, path, message)

const badRequest = (message: string, details: { field: string; message: string }[] = []) =>
  errorResponse(400, 'VALIDATION_ERROR', '/api/v1/authorizations', message, details)

/**
 * The consent already registered by the fake, so the replay answers 200 the
 * way the contract describes.
 */
const registered = new Map<string, { authorizationId: string; createdAt: string }>()

/** The agenda of the beneficiaries the fake knows. */
const AGENDAS: Record<string, { installments: unknown[] }> = {
  'BEN-001': {
    installments: [
      {
        installmentId: 'PAR-001',
        agreementId: 'AGR-001',
        amount: 450,
        discountDate: '2026-12-05',
        status: 'OPEN',
      },
      {
        installmentId: 'PAR-002',
        agreementId: 'AGR-001',
        amount: 300,
        discountDate: '2027-01-05',
        status: 'OPEN',
      },
      {
        installmentId: 'PAR-003',
        agreementId: 'AGR-001',
        amount: 120.5,
        discountDate: '2026-11-20',
        status: 'CLOSED',
      },
    ],
  },
  'BEN-EMPTY': { installments: [] },
}

/** The operations the fake already accepted, by idempotency key. */
const operations = new Map<string, { payload: string; response: Record<string, unknown> }>()

/** The detail of the operation the fake knows. */
const operationDetail = (operationId: string) => ({
  operationId,
  protocol: 'PRT-20261128-0001',
  beneficiaryId: 'BEN-001',
  agreementId: 'AGR-001',
  status: 'PENDING',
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
})

/** The trail of the operation the fake knows. */
const operationEvents = (operationId: string) => ({
  operationId,
  events: [
    {
      eventId: 1,
      previousStatus: null,
      newStatus: 'CREATED',
      eventType: 'OPERATION_CREATED',
      details: 'Operação criada com 2 parcelas',
      rawPayload: null,
      createdAt: '2026-11-28T10:00:05Z',
    },
    {
      eventId: 2,
      previousStatus: 'CREATED',
      newStatus: 'PENDING',
      eventType: 'OPERATION_SUBMITTED',
      details: 'Central aceitou a operação com o protocolo PRT-20261128-0001',
      rawPayload: { protocolo: 'PRT-20261128-0001' },
      createdAt: '2026-11-28T10:00:06Z',
    },
    {
      eventId: 3,
      previousStatus: 'PENDING',
      newStatus: 'PENDING',
      eventType: 'POLL_ATTEMPT',
      details: 'Central respondeu 204 com Retry-After: 2',
      rawPayload: null,
      createdAt: '2026-11-28T10:00:08Z',
    },
    {
      eventId: 4,
      previousStatus: 'PENDING',
      newStatus: 'CONFIRMED',
      eventType: 'OPERATION_CONFIRMED',
      details: 'Central confirmou a operação',
      rawPayload: { status: 'CONFIRMADA' },
      createdAt: '2026-11-28T10:00:10Z',
    },
    {
      eventId: 5,
      previousStatus: 'CONFIRMED',
      newStatus: 'COMPLETED',
      eventType: 'OPERATION_COMPLETED',
      details: 'Conta de recebimento atualizada e operação concluída',
      rawPayload: null,
      createdAt: '2026-11-28T10:00:11Z',
    },
  ],
})

/**
 * The fake of the public API.
 *
 * The Central is fake and the PostgreSQL is the only real dependency of the
 * integration tests; here even the API is fake, so the unit tests stay fast
 * and deterministic. Every handler answers the shape of the public contract.
 */
export const handlers = [
  http.get(`${API_BASE_URL}/api/v1/authorizations/:beneficiaryId`, ({ params }) => {
    const beneficiaryId = String(params.beneficiaryId)

    if (beneficiaryId !== 'BEN-001') {
      return notFound(
        'AUTHORIZATION_NOT_FOUND',
        `/api/v1/authorizations/${beneficiaryId}`,
        'Não há autorização registrada para o beneficiário informado.',
      )
    }

    return HttpResponse.json({
      authorizationId: '0f5a6a3e-6f1a-4d4e-9d2f-6f0b2c8a1d33',
      beneficiaryId,
      agreementId: 'AGR-001',
      createdAt: '2026-11-28T10:00:00Z',
    })
  }),

  http.post(`${API_BASE_URL}/api/v1/authorizations`, async ({ request }) => {
    const body = (await request.json()) as { beneficiaryId?: string; agreementId?: string }
    const beneficiaryId = body.beneficiaryId ?? ''
    const agreementId = body.agreementId ?? ''

    if (beneficiaryId.length === 0 || agreementId.length === 0) {
      return badRequest('O corpo da requisição é inválido.')
    }

    if (beneficiaryId === 'BEN-000') {
      return badRequest('O beneficiário informado não é válido.', [
        { field: 'beneficiaryId', message: 'Beneficiário inexistente.' },
      ])
    }

    const key = `${beneficiaryId}:${agreementId}`
    const existing = registered.get(key)

    if (existing !== undefined) {
      return HttpResponse.json(
        {
          authorizationId: existing.authorizationId,
          beneficiaryId,
          agreementId,
          createdAt: existing.createdAt,
        },
        { status: 200 },
      )
    }

    const authorization = {
      authorizationId: '7f0f5d5e-2d6a-4f2e-9f4e-1b2c3d4e5f60',
      createdAt: '2026-11-28T10:00:00Z',
    }
    registered.set(key, authorization)

    return HttpResponse.json(
      { ...authorization, beneficiaryId, agreementId },
      { status: 201 },
    )
  }),

  http.get(`${API_BASE_URL}/api/v1/beneficiaries/:beneficiaryId/agenda`, ({ params }) => {
    const beneficiaryId = String(params.beneficiaryId)
    const path = `/api/v1/beneficiaries/${beneficiaryId}/agenda`

    if (beneficiaryId === 'BEN-FORBIDDEN') {
      return errorResponse(
        403,
        'AUTHORIZATION_REQUIRED',
        path,
        'O beneficiário informado não tem consentimento registrado.',
      )
    }

    const agenda = AGENDAS[beneficiaryId]

    if (agenda === undefined) {
      return notFound(
        'BENEFICIARY_NOT_FOUND',
        path,
        'A Central não conhece o beneficiário informado.',
      )
    }

    return HttpResponse.json({ beneficiaryId, installments: agenda.installments })
  }),

  http.get(`${API_BASE_URL}/api/v1/beneficiaries`, ({ request }) => {
    const url = new URL(request.url)
    const query = (url.searchParams.get('query') ?? '').toLowerCase()
    const code = url.searchParams.get('code')
    const cpf = url.searchParams.get('cpf')
    const name = (url.searchParams.get('name') ?? '').toLowerCase()
    const activeOnly = url.searchParams.get('activeAuthorizationOnly') === 'true'
    const page = Math.max(0, Number(url.searchParams.get('page')) || 0)
    const size = Math.max(1, Math.min(Number(url.searchParams.get('size')) || 20, 20))

    const rawCpf = (id: string): string | null => {
      switch (id) {
        case 'BEN-001':
          return '12345678901'
        case 'BEN-REJ':
          return '98765432100'
        case 'BEN-MARGIN':
          return '11122233344'
        case 'BEN-TIMEOUT':
          return '22233344455'
        default:
          return null
      }
    }

    const all = [
      {
        beneficiaryId: 'BEN-001',
        name: 'Ana Souza',
        cpfMasked: '***.456.789-**',
        agreementId: 'AGR-001',
        activeAuthorization: true,
        openInstallments: 3,
      },
      {
        beneficiaryId: 'BEN-REJ',
        name: 'Carlos Reis',
        cpfMasked: '***.321.654-**',
        agreementId: 'AGR-003',
        activeAuthorization: false,
        openInstallments: 1,
      },
      {
        beneficiaryId: 'BEN-MARGIN',
        name: 'Marina Alves',
        cpfMasked: '***.222.111-**',
        agreementId: 'AGR-004',
        activeAuthorization: false,
        openInstallments: 0,
      },
      {
        beneficiaryId: 'BEN-TIMEOUT',
        name: 'Luiz Mendes',
        cpfMasked: '***.444.333-**',
        agreementId: 'AGR-005',
        activeAuthorization: true,
        openInstallments: 2,
      },
    ]

    const filtered = all.filter((beneficiary) => {
      if (code !== null && beneficiary.beneficiaryId !== code) return false
      if (cpf !== null && rawCpf(beneficiary.beneficiaryId) !== cpf) return false
      if (query.length > 0) {
        const id = beneficiary.beneficiaryId.toLowerCase()
        const label = beneficiary.name.toLowerCase()
        if (id.indexOf(query) < 0 && label.indexOf(query) < 0) return false
      }
      if (name.length > 0 && beneficiary.name.toLowerCase().indexOf(name) < 0)
        return false
      if (activeOnly && !beneficiary.activeAuthorization) return false
      return true
    })

    const total = filtered.length
    const from = Math.min(page * size, total)
    const items = filtered.slice(from, from + size)

    return HttpResponse.json({
      items,
      page,
      size,
      totalElements: total,
      totalPages: total === 0 ? 0 : Math.ceil(total / size),
    })
  }),

  http.get(`${API_BASE_URL}/api/v1/portability-operations`, ({ request }) => {
    // Newest first; mirrors the paged shape of POST. The mock seeds BEN-001/AGR-001
    // so the list and "operações recentes" screens render even without a POST.
    const url = new URL(request.url)
    const beneficiaryId = url.searchParams.get('beneficiaryId')
    const seed = {
      operationId: 'c1a2b3c4-d5e6-4f70-8a91-b2c3d4e5f601',
      protocol: 'PRT-20261128-0001',
      beneficiaryId: 'BEN-001',
      agreementId: 'AGR-001',
      status: 'CONFIRMED',
      totalAmount: 750,
      createdAt: '2026-11-28T10:00:05Z',
      updatedAt: '2026-11-28T10:00:10Z',
    }
    const fromMap = Array.from(operations.values())
      .map((entry) => entry.response)
      .map((operation, index) => ({
        operationId: String(operation.operationId),
        protocol: 'PRT-20261128-0001',
        beneficiaryId: String(operation.beneficiaryId ?? 'BEN-001'),
        agreementId: String(operation.agreementId ?? 'AGR-001'),
        status: String(operation.status),
        totalAmount: Number(operation.totalAmount ?? 0),
        createdAt: String(operation.createdAt ?? '2026-11-28T10:00:05Z'),
        updatedAt: String(operation.updatedAt ?? '2026-11-28T10:00:05Z'),
        idempotencyKey: `HIST-20260328-T0000${index}`,
      }))
      .reverse()
    const items = [seed, ...fromMap].filter(
      (operation) =>
        beneficiaryId === null ||
        beneficiaryId.length === 0 ||
        operation.beneficiaryId === beneficiaryId,
    )

    return HttpResponse.json({
      items,
      page: 0,
      size: items.length,
      totalElements: items.length,
      totalPages: items.length === 0 ? 0 : 1,
    })
  }),

  http.post(`${API_BASE_URL}/api/v1/portability-operations`, async ({ request }) => {
    const key = request.headers.get('idempotency-key') ?? ''
    const body = (await request.json()) as {
      beneficiaryId?: string
      agreementId?: string
      installmentIds?: string[]
      assigneeCreditor?: string
      receivingAccount?: { bank?: string; branch?: string; account?: string }
    }

    if (key.length === 0) {
      return errorResponse(
        400,
        'IDEMPOTENCY_KEY_REQUIRED',
        '/api/v1/portability-operations',
        'A chave de idempotência é obrigatória.',
      )
    }

    const installmentIds = body.installmentIds ?? []

    if (installmentIds.length === 0) {
      return errorResponse(
        400,
        'VALIDATION_ERROR',
        '/api/v1/portability-operations',
        'Nenhuma parcela foi informada.',
      )
    }

    const closed = installmentIds.find((installmentId) => installmentId === 'PAR-003')
    if (closed !== undefined) {
      return errorResponse(
        422,
        'INSTALLMENT_NOT_ELIGIBLE',
        '/api/v1/portability-operations',
        `A parcela ${closed} não está aberta.`,
        [{ field: 'installmentIds', message: `${closed} está CLOSED` }],
      )
    }

    const payload = JSON.stringify(body)
    const existing = operations.get(key)

    if (existing !== undefined) {
      if (existing.payload !== payload) {
        return errorResponse(
          409,
          'IDEMPOTENCY_CONFLICT',
          '/api/v1/portability-operations',
          'A chave de idempotência já foi usada com outro conteúdo.',
        )
      }

      return HttpResponse.json(existing.response, {
        status: 202,
        headers: { 'Idempotent-Replay': 'true' },
      })
    }

    const response = {
      operationId: 'c1a2b3c4-d5e6-4f70-8a91-b2c3d4e5f601',
      protocol: 'PRT-20261128-0001',
      status: 'PENDING',
      totalAmount: 750,
      createdAt: '2026-11-28T10:00:05Z',
    }
    operations.set(key, { payload, response })

    return HttpResponse.json(response, {
      status: 202,
      headers: { 'Idempotent-Replay': 'false' },
    })
  }),

  http.get(`${API_BASE_URL}/api/v1/portability-operations/:operationId`, ({ params }) => {
    const operationId = String(params.operationId)

    if (operationId === 'OPERATION-UNKNOWN') {
      return notFound(
        'OPERATION_NOT_FOUND',
        `/api/v1/portability-operations/${operationId}`,
        'A operação informada não existe.',
      )
    }

    return HttpResponse.json(operationDetail(operationId))
  }),

  http.get(`${API_BASE_URL}/api/v1/portability-operations/:operationId/events`, ({ params }) => {
    const operationId = String(params.operationId)

    if (operationId === 'OPERATION-UNKNOWN') {
      return notFound(
        'OPERATION_NOT_FOUND',
        `/api/v1/portability-operations/${operationId}/events`,
        'A operação informada não existe.',
      )
    }

    if (operationId === 'OPERATION-WITHOUT-EVENTS') {
      return HttpResponse.json({ operationId, events: [] })
    }

    return HttpResponse.json(operationEvents(operationId))
  }),
]
