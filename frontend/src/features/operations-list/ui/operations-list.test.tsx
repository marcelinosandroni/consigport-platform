import { act, render, screen, fireEvent } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { OperationsList } from './operations-list.tsx'
vi.mock('../lib/receipt-pdf.ts', () => ({
  generateReceiptPdf: vi.fn(() => new Uint8Array()),
}))
import { generateReceiptPdf } from '../lib/receipt-pdf.ts'
import type { components } from '../../../shared/api/schema.ts'
import { I18nProvider } from '../../../shared/i18n/provider.tsx'
import { QueryProvider } from '../../../shared/api/query-provider.tsx'

type OperationSummary = components['schemas']['OperationSummary']

const listPage = (items: OperationSummary[]) => ({
  items,
  page: 0,
  size: 100,
  totalElements: items.length,
  totalPages: 1,
})

const operation = (id: string, partial: Partial<OperationSummary>): OperationSummary => ({
  operationId: id,
  protocol: `PRT-20261${id.padStart(3, '0')}-000${id}`,
  beneficiaryId: 'BEN-001',
  status: 'PENDING',
  totalAmount: 0,
  createdAt: '2026-11-20T10:00:00Z',
  updatedAt: '2026-11-20T10:00:00Z',
  ...partial,
})

const OP_COMPLETED = operation('1', {
  protocol: 'PRT-20261123-0001',
  status: 'COMPLETED',
  totalAmount: 750,
  updatedAt: '2026-11-23T10:00:00Z',
})
const OP_REJECTED = operation('2', {
  protocol: 'PRT-20261124-0002',
  status: 'REJECTED',
  totalAmount: 300,
  updatedAt: '2026-11-24T10:00:00Z',
})
const OP_PENDING = operation('3', {
  protocol: 'PRT-20261125-0003',
  status: 'PENDING',
  totalAmount: 500,
  updatedAt: '2026-11-25T10:00:00Z',
})

const details: Record<string, unknown> = {
  1: {
    operationId: '1', protocol: 'PRT-20261123-0001', beneficiaryId: 'BEN-001',
    agreementId: 'AGR-001', status: 'COMPLETED', totalAmount: 750,
    installments: [
      { installmentId: 'PAR-1', agreementId: 'AGR-001', amount: 250, discountDate: '2026-12-05' },
      { installmentId: 'PAR-2', agreementId: 'AGR-001', amount: 250, discountDate: '2026-12-05' },
      { installmentId: 'PAR-3', agreementId: 'AGR-001', amount: 250, discountDate: '2026-12-05' },
    ],
    assigneeCreditor: 'ConsigPort', receivingAccount: { bank: '001', branch: '1234', account: '56789-0' },
    rejectionReason: null, retryCount: 0, accountUpdatedAt: null,
    createdAt: '2026-11-23T10:00:00Z', updatedAt: '2026-11-23T10:00:00Z',
  },
  2: {
    operationId: '2', protocol: 'PRT-20261124-0002', beneficiaryId: 'BEN-001',
    agreementId: 'AGR-001', status: 'REJECTED', totalAmount: 300,
    installments: [
      { installmentId: 'PAR-4', agreementId: 'AGR-001', amount: 150, discountDate: '2026-12-05' },
      { installmentId: 'PAR-5', agreementId: 'AGR-001', amount: 150, discountDate: '2026-12-05' },
    ],
    assigneeCreditor: 'ConsigPort', receivingAccount: { bank: '001', branch: '1234', account: '56789-0' },
    rejectionReason: 'MARGIN_INSUFFICIENT', retryCount: 1, accountUpdatedAt: null,
    createdAt: '2026-11-24T10:00:00Z', updatedAt: '2026-11-24T10:00:00Z',
  },
  3: {
    operationId: '3', protocol: 'PRT-20261125-0003', beneficiaryId: 'BEN-001',
    agreementId: 'AGR-001', status: 'PENDING', totalAmount: 500,
    installments: [
      { installmentId: 'PAR-6', agreementId: 'AGR-001', amount: 500, discountDate: '2026-12-05' },
    ],
    assigneeCreditor: 'ConsigPort', receivingAccount: { bank: '001', branch: '1234', account: '56789-0' },
    rejectionReason: null, retryCount: 0, accountUpdatedAt: null,
    createdAt: '2026-11-25T10:00:00Z', updatedAt: '2026-11-25T10:00:00Z',
  },
}

const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
  const url = typeof input === 'string' ? input : (input as Request).url
  if (url.includes('?page=')) {
    return new Response(JSON.stringify(listPage([OP_COMPLETED, OP_REJECTED, OP_PENDING])), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  }
  const match = url.match(/\/portability-operations\/([^/]+)$/)
  if (match) {
    const detail = details[match[1]!]
    if (detail) {
      return new Response(JSON.stringify(detail), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }
    return new Response(
      JSON.stringify({ code: 'OPERATION_NOT_FOUND', message: 'não existe', locale: 'pt-BR', timestamp: '', path: '', details: [] }),
      { status: 404, headers: { 'Content-Type': 'application/json' } },
    )
  }
  return new Response(null, { status: 404 })
})

const DEFAULT_FILTERS = { status: 'all', period: '30d', search: '' } as const

const renderScreen = ({
  initialOperations = [OP_COMPLETED, OP_REJECTED, OP_PENDING],
  beneficiaryId = 'BEN-001',
  filters = DEFAULT_FILTERS,
}: {
  initialOperations?: OperationSummary[]
  beneficiaryId?: string
  filters?: { status: 'all' | 'inProgress' | 'completed' | 'rejected'; period: '7d' | '30d' | 'all'; search: string }
} = {}) =>
  render(
    <I18nProvider>
      <QueryProvider>
        <OperationsList
          initialOperations={initialOperations}
          beneficiaryId={beneficiaryId}
          filters={filters}
          locale='pt-BR'
        />
      </QueryProvider>
    </I18nProvider>,
  )

const settle = async (milliseconds = 0) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(milliseconds)
  })
}

// The period filter ("7d" / "30d") compares against the wall clock; the
// fixtures are dated November 2026, so the clock is pinned three days after
// the newest one: the 30-day window sees them all and the 7-day window none.
const FIXED_NOW = new Date('2026-12-03T12:00:00Z')

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(FIXED_NOW)
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockClear()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.resetAllMocks()
})

describe('OperationsList', () => {
  it('lista as operações do beneficiário da sessão com protocolo, beneficiário, parcelas, total, status e atualização', async () => {
    renderScreen()
    await settle()
    await settle()

    expect(screen.getByText('PRT-20261125-0003')).toBeInTheDocument()
    expect(screen.getAllByText('BEN-001')).toHaveLength(3)
    expect(screen.getByText(/R\$\s*750,00/)).toBeInTheDocument()
    expect(screen.getByText('CONCLUÍDA')).toBeInTheDocument()
    expect(screen.getByText('REJEITADA')).toBeInTheDocument()
    expect(screen.getByText('EM ANDAMENTO')).toBeInTheDocument()
    // parcelas vêm do detalhe de cada operação
    expect(screen.getByText('3')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.getByText('1')).toBeInTheDocument()
  })

  it('apenas requisição inicial, a busca por protocolo filtra sem nova requisição (AC-03)', async () => {
    renderScreen()
    await settle()
    await settle()
    const callsAfterLoad = fetchMock.mock.calls.length

    const search = screen.getByPlaceholderText('Buscar por protocolo')
    fireEvent.change(search, { target: { value: 'PRT-20261123' } })

    await settle()
    expect(fetchMock.mock.calls.length).toBe(callsAfterLoad)

    expect(screen.getByText('PRT-20261123-0001')).toBeInTheDocument()
    expect(screen.queryByText('PRT-20261124-0002')).not.toBeInTheDocument()
    expect(screen.queryByText('PRT-20261125-0003')).not.toBeInTheDocument()
  })

  it('o filtro de status mostra apenas rejeitadas e o motivo aparece no título do badge (AC-02)', async () => {
    renderScreen()
    await settle()
    await settle()

    const statusSelect = screen.getByLabelText('Status')
    fireEvent.change(statusSelect, { target: { value: 'rejected' } })
    await settle()

    expect(screen.getByText('REJEITADA')).toBeInTheDocument()
    expect(screen.queryByText('CONCLUÍDA')).not.toBeInTheDocument()
    expect(screen.queryByText('EM ANDAMENTO')).not.toBeInTheDocument()

    const badge = screen.getByText('REJEITADA')
    expect(badge).toHaveAttribute('title', expect.stringContaining('MARGIN_INSUFFICIENT'))
  })

  it('o filtro de período mostra apenas os últimos 7 dias', async () => {
    renderScreen()
    await settle()
    await settle()

    const periodSelect = screen.getByLabelText('Período')
    fireEvent.change(periodSelect, { target: { value: '7d' } })
    await settle()

    // Nenhuma das operações mockadas cai nos últimos 7 dias (datas de novembro)
    expect(screen.getByText('Nenhuma operação encontrada')).toBeInTheDocument()
  })

  it('sem operações para o beneficiário mostra o estado vazio', async () => {
    renderScreen({ initialOperations: [] })

    expect(screen.getByText('Nenhuma operação encontrada')).toBeInTheDocument()
    expect(screen.queryByText('PRT-20261123-0001')).not.toBeInTheDocument()
  })

  it('ver trilha navega para a trilha da operação', async () => {
    renderScreen()
    await settle()
    await settle()

    const trails = screen.getAllByRole('link', { name: 'Ver trilha' })
    expect(
      trails.some((trail) => trail.getAttribute('href') === '/auditoria?operationId=1'),
    ).toBe(true)
  })

  it('names the failure when the API refuses the list', async () => {
    fetchMock.mockImplementation(async () =>
      new Response(
        JSON.stringify({
          code: 'INTERNAL_ERROR',
          message: 'Falha interna.',
          locale: 'pt-BR',
          timestamp: '2026-11-28T10:00:05Z',
          path: '/api/v1/portability-operations',
          details: [],
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } },
      ),
    )

    renderScreen()
    await settle()

    // The island takes over from the first answer: a refusal is a state of
    // the screen — not a broken one. React Query retries inside the
    // window of the fake clock before naming the failure.
    await settle(30_000)

    expect(screen.getByText('Algo quebrou do nosso lado. Tente de novo.')).toBeInTheDocument()
    expect(screen.queryByText('PRT-20261125-0003')).not.toBeInTheDocument()
  })

  it('carries the search in the address when the reader confirms it with Enter', async () => {
    renderScreen()
    await settle()
    await settle()

    const search = screen.getByPlaceholderText('Buscar por protocolo')
    fireEvent.change(search, { target: { value: 'PRT-20261125' } })
    fireEvent.keyDown(search, { key: 'Enter' })

    expect(window.location.search).toContain('search=PRT-20261125')
  })

  it('shows every period when the filter says so', async () => {
    renderScreen()
    await settle()
    await settle()

    fireEvent.change(screen.getByLabelText('Período'), { target: { value: 'all' } })
    await settle()

    // The operations are from November: only "all" shows them again.
    expect(screen.getByText('PRT-20261125-0003')).toBeInTheDocument()
  })

  it('leaves the details in memory when the filter narrows and widens again', async () => {
    renderScreen()
    await settle()
    await settle()

    const callsAfterLoad = fetchMock.mock.calls.length

    // Narrows to one operation and comes back: every detail is already in
    // memory, so the widening asks the API for nothing new.
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'rejected' } })
    await settle()
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'all' } })
    await settle()
    await settle()

    expect(screen.getByText('PRT-20261125-0003')).toBeInTheDocument()
    expect(fetchMock.mock.calls.length).toBe(callsAfterLoad)
  })

  it('shows a dash for an operation whose protocol has not arrived yet', async () => {
    const noProtocol = operation('9', { protocol: null, status: 'COMPLETED', updatedAt: '2026-11-26T10:00:00Z' })
    const fetchWithNoProtocol = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : (input as Request).url
      if (url.includes('?page=')) {
        return new Response(
          JSON.stringify(listPage([OP_COMPLETED, noProtocol])),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      return new Response(null, { status: 404 })
    })
    vi.stubGlobal('fetch', fetchWithNoProtocol)

    renderScreen({ initialOperations: [OP_COMPLETED, noProtocol] })
    await settle()
    await settle()

    // A search by protocol filters out an operation that has none.
    expect(screen.getAllByRole('link', { name: 'Ver trilha' })).toHaveLength(2)
    fireEvent.change(screen.getByPlaceholderText('Buscar por protocolo'), {
      target: { value: 'PRT-20261123' },
    })
    await settle()
    expect(screen.getAllByRole('link', { name: 'Ver trilha' })).toHaveLength(1)

    // The protocol cell has no protocol to show: a dash stands for it.
    fireEvent.change(screen.getByPlaceholderText('Buscar por protocolo'), {
      target: { value: '' },
    })
    await settle()
    const protocolCells = [...document.querySelectorAll('td.font-mono')]
    expect(protocolCells.some((cell) => cell.textContent === '—')).toBe(true)

    // The receipt of an operation with no protocol and no loaded detail
    // still names a file: the receipt is the operation's, not the id's.
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:fake' as unknown as string)
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {})

    const receipt = screen
      .getAllByRole('button', { name: 'Baixar comprovante' })
      .find((button) => !button.hasAttribute('disabled')) as HTMLButtonElement
    fireEvent.click(receipt)
    await settle()

    expect(vi.mocked(generateReceiptPdf)).toHaveBeenCalledWith(
      expect.objectContaining({ protocol: null, installments: 0 }),
    )
    expect(clickSpy).toHaveBeenCalled()

    clickSpy.mockRestore()
    vi.spyOn(URL, 'createObjectURL').mockRestore()
    vi.stubGlobal('fetch', fetchMock)
    vi.unstubAllGlobals()
  })

  it('baixa o comprovante apenas em operações terminais e constrói o PDF com os dados da operação', async () => {
    renderScreen()
    await settle()
    await settle()
    await settle()

    const generatePdfMock = vi.mocked(generateReceiptPdf)
    generatePdfMock.mockReturnValue(new Uint8Array([1, 2, 3]))

    const buttons = screen.getAllByRole('button', { name: 'Baixar comprovante' })
    // OP-3 (pendente, primeira linha por data): desabilitado
    expect(buttons[0]!).toBeDisabled()
    // OP-2 (rejeitada) e OP-1 (concluída): habilitados
    expect(buttons[1]!).not.toBeDisabled()
    expect(buttons[2]!).not.toBeDisabled()

    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:fake' as unknown as string)
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {})

    fireEvent.click(buttons[2]!)
    await settle()

    expect(generatePdfMock).toHaveBeenCalledWith(
      expect.objectContaining({
        protocol: 'PRT-20261123-0001',
        beneficiaryId: 'BEN-001',
        installments: 3,
        status: 'COMPLETED',
      }),
    )
    expect(clickSpy).toHaveBeenCalled()

    clickSpy.mockRestore()
    vi.spyOn(URL, 'createObjectURL').mockRestore()
  })

  it('reads past the first page so a freshly created operation is never invisible', async () => {
    const OP_OLD = operation('10', {
      protocol: 'PRT-20261101-0010',
      status: 'COMPLETED',
      totalAmount: 500,
      updatedAt: '2026-11-01T10:00:00Z',
    })
    const OP_FRESH = operation('11', {
      protocol: 'PRT-20261120-0011',
      status: 'PENDING',
      totalAmount: 300,
      updatedAt: '2026-11-20T10:00:00Z',
    })
    const OP_STRANGER = operation('12', {
      protocol: 'PRT-20261102-0012',
      beneficiaryId: 'BEN-002',
      status: 'COMPLETED',
      totalAmount: 100,
      updatedAt: '2026-11-02T10:00:00Z',
    })

    const pagedFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : (input as Request).url
      if (url.includes('?page=')) {
        const page = new URL(url).searchParams.get('page') ?? '0'
        // Two pages: the freshly created operation lands past page zero.
        const body =
          page === '1'
            ? { items: [OP_FRESH], page: 1, size: 100, totalElements: 3, totalPages: 2 }
            : { items: [OP_STRANGER, OP_OLD], page: 0, size: 100, totalElements: 3, totalPages: 2 }
        return new Response(JSON.stringify(body), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      return new Response(null, { status: 404 })
    })
    vi.stubGlobal('fetch', pagedFetch)

    // The first paint carries nothing: the island must read the whole
    // catalogue, not just the first page the old code asked for.
    renderScreen({
      initialOperations: [],
      filters: { status: 'all', period: 'all', search: '' },
    })
    await settle()
    await settle()

    // The freshly created operation lives on page 1: before the fix (a single
    // page 0 request) it was invisible in "Minhas operações". Now it shows,
    // next to the beneficiary's older one, and the stranger's row is filtered
    // out.
    expect(screen.getByText('PRT-20261120-0011')).toBeInTheDocument()
    expect(screen.getByText('PRT-20261101-0010')).toBeInTheDocument()
    expect(screen.queryByText('PRT-20261102-0012')).not.toBeInTheDocument()

    // Correctly ordered: the newer operation first.
    const trails = screen.getAllByRole('link', { name: 'Ver trilha' })
    expect(trails).toHaveLength(2)
    expect(trails[0]!.getAttribute('href')).toContain('operationId=11')
    expect(trails[1]!.getAttribute('href')).toContain('operationId=10')

    // The pagination really walked page 0 and page 1.
    const pages = pagedFetch.mock.calls
      .map(([input]) => (typeof input === 'string' ? input : (input as Request).url))
      .filter((url) => url.includes('?page='))
      .map((url) => new URL(url).searchParams.get('page'))
    expect(pages).toContain('0')
    expect(pages).toContain('1')

    vi.stubGlobal('fetch', fetchMock)
    vi.unstubAllGlobals()
  })
})
