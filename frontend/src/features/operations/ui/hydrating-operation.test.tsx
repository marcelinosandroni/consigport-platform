import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { HydratingOperation } from './hydrating-operation.tsx'
import type { OperationDetail } from './use-operation-polling.ts'
import { QueryProvider } from '../../../shared/api/query-provider.tsx'
import { I18nProvider } from '../../../shared/i18n/provider.tsx'

/**
 * The panel that waits for the services.
 *
 * The server render drew the shell because the API went silent; the
 * island asks again every two seconds and hands the first answer to the
 * panel, which owns the schedule from there. The clock is fake and the
 * fetch is a stub.
 */

const operation = (): OperationDetail =>
  ({
    operationId: 'OP-1',
    protocol: 'PRT-20261128-0001',
    beneficiaryId: 'BEN-001',
    agreementId: 'AGR-001',
    status: 'PENDING',
    totalAmount: 750,
    installments: [
      { installmentId: 'PAR-001', agreementId: 'AGR-001', amount: 450, discountDate: '2026-12-05' },
    ],
    assigneeCreditor: 'ConsigPort',
    receivingAccount: { bank: '001', branch: '1234', account: '56789-0' },
    rejectionReason: null,
    retryCount: 0,
    accountUpdatedAt: null,
    createdAt: '2026-11-28T10:00:05Z',
    updatedAt: '2026-11-28T10:00:05Z',
  }) as unknown as OperationDetail

const renderIsland = () =>
  render(
    <I18nProvider>
      <QueryProvider>
        <HydratingOperation operationId='OP-1' locale='pt-BR' />
      </QueryProvider>
    </I18nProvider>,
  )

const settle = async (milliseconds = 0) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(milliseconds)
  })
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('HydratingOperation', () => {
  it('draws the skeleton and says why while the API is silent', async () => {
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('fetch failed')
    })

    renderIsland()
    await settle()

    expect(screen.getByText('Os dados chegam assim que os serviços acordam.')).toHaveTextContent('Os dados chegam assim que os serviços acordam.')
    expect(screen.queryByText('Em andamento')).not.toBeInTheDocument()
  })

  it('hydrates the panel when the services answer', async () => {
    let calls = 0
    vi.stubGlobal('fetch', async () => {
      calls += 1
      if (calls === 1) {
        throw new TypeError('fetch failed')
      }
      return new Response(JSON.stringify(operation()), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    })

    renderIsland()
    await settle()

    expect(screen.queryByText('Em andamento')).not.toBeInTheDocument()

    await settle(2000)

    // The panel takes over from the first answer: the state is on screen.
    expect(screen.getByText('Em andamento')).toBeInTheDocument()
    expect(screen.getByText('PRT-20261128-0001')).toBeInTheDocument()
  })

  it('names the state when the API wakes up and refuses', async () => {
    vi.stubGlobal('fetch', async () =>
      new Response(
        JSON.stringify({
          code: 'OPERATION_NOT_FOUND',
          message: 'A operação informada não existe.',
          locale: 'pt-BR',
          timestamp: '2026-11-28T10:00:05Z',
          path: '/api/v1/portability-operations/OP-1',
          details: [],
        }),
        { status: 404, headers: { 'Content-Type': 'application/json' } },
      ),
    )

    renderIsland()
    await settle()

    // The catalog of the interface, keyed by the stable code.
    expect(screen.getByText('A operação não existe.')).toBeInTheDocument()
  })

  it('names any other refusal as a failure of the read', async () => {
    vi.stubGlobal('fetch', async () =>
      new Response(
        JSON.stringify({
          code: 'INTERNAL_ERROR',
          message: 'Falha interna.',
          locale: 'pt-BR',
          timestamp: '2026-11-28T10:00:05Z',
          path: '/api/v1/portability-operations/OP-1',
          details: [],
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } },
      ),
    )

    renderIsland()
    await settle()

    expect(screen.getByText('Algo quebrou do nosso lado. Tente de novo.')).toBeInTheDocument()
  })
})